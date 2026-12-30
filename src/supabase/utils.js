import { supabase } from './init'
import CError from '../error/Error'
import { saveLastPoll, getLastPolls } from '../utils/storage'
import { ERROR_CODES, QUIZ_SESSION_ALLOWED_DURATIONS } from '../const/Const'

async function ensureAuth () {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) await supabase.auth.signInAnonymously()
  return (await supabase.auth.getUser()).data.user
}

async function insertPoll (fields) {
  const user = await ensureAuth()
  const { data: poll, error } = await supabase
    .from('polls')
    .insert({ ...fields, author_id: fields.anonymous ? null : user.id })
    .select('id')
    .single()
  if (error) throw CError.fromError(error)
  return poll.id
}

async function insertOptions (pollId, opts) {
  const { error } = await supabase
    .from('options')
    .insert(opts.map(o => ({ poll_id: pollId, title: o.title, image: o.image || null, image_public_id: o.image_public_id || null, color: o.color || null, is_correct: o.is_correct || false })))
  if (error) throw CError.fromError(error)
}

function dedupeOptions (options) {
  return [...new Map(
    options.filter(o => o.title.trim().length > 0)
      .map(o => ({ ...o, title: o.title.trim() }))
      .map(o => [o.title.toLowerCase(), o])
  ).values()]
}

async function createPoll ({ title, options, durationMinutes = 30, pollType = 'multiple_choice', anonymous = false, blind = false, deleteDelayMinutes = null, description = null, versus = false }) {
  title = title.trim()
  if (title.length < 3 || title.length > 200) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Invalid poll data')
  if (blind && deleteDelayMinutes === 0) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Blind poll requires a delete delay')

  const base = { title, description: description || null, anonymous, duration_minutes: durationMinutes, poll_type: pollType, blind, delete_delay_minutes: deleteDelayMinutes }

  if (pollType === 'multiple_choice' || pollType === 'quiz') {
    const unique = dedupeOptions(options)
    if (unique.length < 2) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Invalid poll data')
    if (pollType === 'quiz' && !unique.some(o => o.is_correct)) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Quiz requires a correct answer')
    const pollId = await insertPoll({ ...base, versus: pollType === 'multiple_choice' && versus && unique.length === 2 })
    await insertOptions(pollId, unique)
    saveLastPoll({ id: pollId, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes })
    return pollId
  }

  if (pollType === 'word_cloud') {
    const pollId = await insertPoll(base)
    saveLastPoll({ id: pollId, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes })
    return pollId
  }

  if (pollType === 'rating') {
    const scale = options?.ratingScale ?? 5
    if (![5, 10].includes(scale)) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Invalid rating scale')
    const pollId = await insertPoll({ ...base, rating_scale: scale })
    saveLastPoll({ id: pollId, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes })
    return pollId
  }

  if (pollType === 'ranking') {
    const unique = dedupeOptions(options)
    if (unique.length < 2) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Invalid poll data')
    const pollId = await insertPoll(base)
    await insertOptions(pollId, unique)
    saveLastPoll({ id: pollId, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes })
    return pollId
  }

  throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Invalid poll type')
}

async function getPoll (id) {
  const { data, error } = await supabase
    .from('polls')
    .select('id, title, description, created_at, closed_at, author_id, duration_minutes, poll_type, blind, delete_delay_minutes, rating_scale, image_url, explanation, session_id, versus')
    .eq('id', id)
    .single()
  if (error || !data) throw CError.fromCode(ERROR_CODES.POLL_NOT_FOUND)
  return {
    ...data,
    createdAt: { seconds: new Date(data.created_at).getTime() / 1000 },
    durationMinutes: data.duration_minutes,
    pollType: data.poll_type,
    closedAt: data.closed_at || null,
    blind: data.blind ?? false,
    deleteDelayMinutes: data.delete_delay_minutes ?? null,
    description: data.description || null,
    ratingScale: data.rating_scale ?? null,
    imageUrl: data.image_url || null,
    explanation: data.explanation || null,
    sessionId: data.session_id || null,
    versus: data.versus ?? false
  }
}

async function getOptions (id) {
  const user = await ensureAuth()

  const { data: opts, error } = await supabase
    .from('options')
    .select('id, title, image, color, is_correct')
    .eq('poll_id', id)
  if (error) throw CError.fromCode(ERROR_CODES.POLL_NOT_FOUND)
  if (!opts?.length) return []

  const { data: userVotes } = await supabase
    .from('votes')
    .select('option_id')
    .eq('poll_id', id)
    .eq('user_id', user.id)

  const votedId = userVotes?.[0]?.option_id
  const result = opts.map(o => ({ ...o, voted: o.id === votedId }))

  if (votedId) {
    const polls = getLastPolls()
    const idx = polls.findIndex(p => p.id === id)
    if (idx !== -1 && !polls[idx].voted) saveLastPoll({ ...polls[idx], voted: true })
  }

  return result
}

async function setVote ({ voteId, pollId }) {
  const user = await ensureAuth()

  const { error } = await supabase.from('votes').upsert(
    { poll_id: pollId, option_id: voteId, user_id: user.id },
    { onConflict: 'poll_id,user_id' }
  )
  if (error) {
    if (error.code === '42501') throw CError.fromCode(ERROR_CODES.POLL_CLOSED)
    throw CError.fromError(error)
  }

  const polls = getLastPolls()
  const idx = polls.findIndex(p => p.id === pollId)
  if (idx !== -1) saveLastPoll({ ...polls[idx], voted: true })
}

async function getResults (id) {
  const { data: opts, error } = await supabase
    .from('options')
    .select('id, title, image, color, is_correct')
    .eq('poll_id', id)
  if (error) throw CError.fromError(error)

  const { data: counts } = await supabase
    .from('vote_counts')
    .select('option_id, votes')
    .eq('poll_id', id)

  return opts.map(o => ({
    ...o,
    votes: counts?.find(c => c.option_id === o.id)?.votes ?? 0
  }))
}

async function extendPoll (pollId, extraMinutes) {
  const user = await ensureAuth()
  const { data: poll, error: fetchError } = await supabase
    .from('polls')
    .select('duration_minutes')
    .eq('id', pollId)
    .eq('author_id', user.id)
    .single()
  if (fetchError || !poll) throw CError.fromCode(ERROR_CODES.POLL_NOT_FOUND)
  const { error } = await supabase
    .from('polls')
    .update({ duration_minutes: poll.duration_minutes + extraMinutes })
    .eq('id', pollId)
    .eq('author_id', user.id)
  if (error) throw CError.fromError(error)
}

async function closePoll (pollId) {
  const user = await ensureAuth()
  const { error } = await supabase
    .from('polls')
    .update({ closed_at: new Date().toISOString() })
    .eq('id', pollId)
    .eq('author_id', user.id)
  if (error) throw CError.fromError(error)
}

async function getWordResponses (pollId) {
  const user = await ensureAuth()
  const { data, error } = await supabase
    .from('word_responses')
    .select('id, response, user_id')
    .eq('poll_id', pollId)
  if (error) throw CError.fromError(error)
  const userResponse = data?.find(r => r.user_id === user.id)
  return { responses: data ?? [], userResponse: userResponse?.response ?? null }
}

async function setWordResponse ({ pollId, response }) {
  const trimmed = response.trim()
  if (!trimmed || trimmed.length > 50) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Invalid response')
  const user = await ensureAuth()
  const { error } = await supabase.from('word_responses').upsert(
    { poll_id: pollId, user_id: user.id, response: trimmed },
    { onConflict: 'poll_id,user_id' }
  )
  if (error) {
    if (error.code === '42501') throw CError.fromCode(ERROR_CODES.POLL_CLOSED)
    throw CError.fromError(error)
  }
}

async function getRankingResponses (pollId) {
  const user = await ensureAuth()
  const { data, error } = await supabase
    .from('ranking_responses')
    .select('option_id, position, user_id')
    .eq('poll_id', pollId)
  if (error) throw CError.fromError(error)
  const userRanking = data?.filter(r => r.user_id === user.id).sort((a, b) => a.position - b.position).map(r => r.option_id) ?? []
  return { responses: data ?? [], userRanking }
}

async function setRankingResponse ({ pollId, orderedOptionIds }) {
  const user = await ensureAuth()
  const rows = orderedOptionIds.map((optionId, i) => ({ poll_id: pollId, user_id: user.id, option_id: optionId, position: i + 1 }))
  const { error } = await supabase.from('ranking_responses').upsert(rows, { onConflict: 'poll_id,user_id,option_id' })
  if (error) {
    if (error.code === '42501') throw CError.fromCode(ERROR_CODES.POLL_CLOSED)
    throw CError.fromError(error)
  }
}

async function getRatingResponses (pollId) {
  const user = await ensureAuth()
  const { data, error } = await supabase
    .from('rating_responses')
    .select('id, value, user_id')
    .eq('poll_id', pollId)
  if (error) throw CError.fromError(error)
  const userResponse = data?.find(r => r.user_id === user.id)
  return { responses: data ?? [], userResponse: userResponse?.value ?? null }
}

async function setRatingResponse ({ pollId, value }) {
  if (!Number.isInteger(value) || value < 1 || value > 10) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Invalid rating value')
  const user = await ensureAuth()
  const { error } = await supabase.from('rating_responses').upsert(
    { poll_id: pollId, user_id: user.id, value },
    { onConflict: 'poll_id,user_id' }
  )
  if (error) {
    if (error.code === '42501') throw CError.fromCode(ERROR_CODES.POLL_CLOSED)
    throw CError.fromError(error)
  }
}

async function createQuizSession ({ title, description, questions, durationMinutes = 30, anonymous = false, blind = false, deleteDelayMinutes = null }) {
  if (title.length < 3 || title.length > 200) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'Invalid title')
  if (!questions || questions.length < 1) throw CError.fromCode(ERROR_CODES.INVALID_DATA, 'At least one question required')
  const safeDuration = QUIZ_SESSION_ALLOWED_DURATIONS.reduce((prev, curr) => Math.abs(curr - durationMinutes) < Math.abs(prev - durationMinutes) ? curr : prev)

  const user = await ensureAuth()

  // Create a placeholder session first to get the id for session_id FK on polls
  const { data: session, error: sessionError } = await supabase
    .from('quiz_sessions')
    .insert({ title, description: description || null, author_id: anonymous ? null : user.id, duration_minutes: safeDuration, blind, delete_delay_minutes: deleteDelayMinutes, poll_ids: [] })
    .select('id')
    .single()
  if (sessionError) throw CError.fromError(sessionError)

  const pollIds = []
  for (const q of questions) {
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .insert({ title: q.title, author_id: anonymous ? null : user.id, duration_minutes: safeDuration, poll_type: 'quiz', blind, delete_delay_minutes: deleteDelayMinutes, image_url: q.imageUrl || null, explanation: q.explanation || null, session_id: session.id })
      .select('id')
      .single()
    if (pollError) throw CError.fromError(pollError)

    const opts = q.options.filter(o => o.title.trim().length > 0)
    const { error: optError } = await supabase
      .from('options')
      .insert(opts.map(o => ({ poll_id: poll.id, title: o.title.trim(), image: o.imageUrl || null, image_public_id: o.imagePublicId || null, color: o.dominantColor || null, is_correct: o.is_correct || false })))
    if (optError) throw CError.fromError(optError)

    pollIds.push(poll.id)
  }

  const { error: updateError } = await supabase
    .from('quiz_sessions')
    .update({ poll_ids: pollIds })
    .eq('id', session.id)
    .eq('author_id', user.id)
  if (updateError) throw CError.fromError(updateError)

  saveLastPoll({ id: session.id, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes: safeDuration, isQuizSession: true })
  return session.id
}

async function getQuizSession (id) {
  const { data, error } = await supabase
    .from('quiz_sessions')
    .select('id, title, description, author_id, duration_minutes, blind, delete_delay_minutes, poll_ids, created_at, closed_at')
    .eq('id', id)
    .single()
  if (error || !data) throw CError.fromCode(ERROR_CODES.POLL_NOT_FOUND)
  return {
    ...data,
    createdAt: { seconds: new Date(data.created_at).getTime() / 1000 },
    durationMinutes: data.duration_minutes,
    blind: data.blind ?? false,
    deleteDelayMinutes: data.delete_delay_minutes ?? null,
    description: data.description || null,
    closedAt: data.closed_at || null
  }
}

async function getQuizSessionStats (pollIds) {
  try {
    const { data: votes, error } = await supabase
      .from('votes')
      .select('poll_id, user_id, option_id')
      .in('poll_id', pollIds)
    if (error) return { completions: 0, userVotes: {} }

    const userVotes = {}
    votes?.forEach(v => {
      if (!userVotes[v.user_id]) userVotes[v.user_id] = {}
      userVotes[v.user_id][v.poll_id] = v.option_id
    })

    const completions = Object.values(userVotes).filter(uv => pollIds.every(pid => uv[pid])).length
    return { completions, userVotes }
  } catch {
    return { completions: 0, userVotes: {} }
  }
}

async function getRankingOptions (pollId) {
  try {
    const { data: opts, error } = await supabase.from('options').select('id, title, image, color').eq('poll_id', pollId)
    if (error) throw CError.fromError(error)
    return opts ?? []
  } catch (err) {
    throw CError.fromError(err)
  }
}

async function getVotesByPollIds (pollIds) {
  try {
    const { data: votes, error } = await supabase.from('votes').select('poll_id, user_id, option_id').in('poll_id', pollIds)
    if (error) throw CError.fromError(error)
    const map = {}
    votes?.forEach(v => { if (!map[v.user_id]) map[v.user_id] = {}; map[v.user_id][v.poll_id] = v.option_id })
    return map
  } catch (err) {
    throw CError.fromError(err)
  }
}

async function getQuizPresenterState (sessionId) {
  const { data } = await supabase
    .from('quiz_presenter_state')
    .select('*')
    .eq('session_id', sessionId)
    .single()
  return data || null
}

async function setQuizPresenterState ({ sessionId, currentIndex, mode, questionDurationSeconds }) {
  const { error } = await supabase
    .from('quiz_presenter_state')
    .upsert({ session_id: sessionId, current_index: currentIndex, mode, question_duration_seconds: questionDurationSeconds, question_started_at: new Date().toISOString(), updated_at: new Date().toISOString() }, { onConflict: 'session_id' })
  if (error) throw CError.fromError(error)
}

async function closeQuizSession (sessionId, pollIds) {
  const user = await ensureAuth()
  const now = new Date().toISOString()
  if (pollIds?.length) {
    const { error: pollsError } = await supabase.from('polls').update({ closed_at: now }).in('id', pollIds)
    if (pollsError) throw CError.fromError(pollsError)
  }
  const { data, error } = await supabase
    .from('quiz_sessions')
    .update({ closed_at: now })
    .eq('id', sessionId)
    .eq('author_id', user.id)
    .select('id')
    .single()
  if (error) throw CError.fromError(error)
  if (!data) throw CError.fromCode(ERROR_CODES.POLL_NOT_FOUND, `closeQuizSession: no row updated — user ${user.id} is not author of session ${sessionId}`)
}

async function registerWebhook ({ pollId, url }) {
  const { data, error } = await supabase
    .from('webhooks')
    .insert({ poll_id: pollId, url })
    .select('secret')
    .single()
  if (error) throw CError.fromError(error)
  return data.secret
}

export { createPoll, getPoll, setVote, getOptions, getResults, getWordResponses, setWordResponse, getRatingResponses, setRatingResponse, getRankingResponses, setRankingResponse, getRankingOptions, closePoll, extendPoll, registerWebhook, createQuizSession, getQuizSession, getQuizSessionStats, getQuizPresenterState, setQuizPresenterState, closeQuizSession, getVotesByPollIds }
