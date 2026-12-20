import { supabase } from './init'
import CError from '../error/Error'
import { saveLastPoll, getLastPolls } from '../utils/storage'

async function ensureAuth () {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) await supabase.auth.signInAnonymously()
  return (await supabase.auth.getUser()).data.user
}

async function createPoll ({ title, options, durationMinutes = 30, pollType = 'multiple_choice', anonymous = false, blind = false, deleteDelayMinutes = null, description = null }) {
  title = title.trim()

  if (blind && deleteDelayMinutes === 0) throw CError.fromCode(17, 'Blind poll requires a delete delay')

  if (pollType === 'multiple_choice' || pollType === 'quiz') {
    options = options
      .filter(o => o.title.trim().length > 0)
      .map(o => ({ ...o, title: o.title.trim() }))
    const unique = [...new Map(options.map(o => [o.title.toLowerCase(), o])).values()]
    if (title.length < 3 || title.length > 200 || unique.length < 2) throw CError.fromCode(17, 'Invalid poll data')
    if (pollType === 'quiz' && !unique.some(o => o.is_correct)) throw CError.fromCode(17, 'Quiz requires a correct answer')

    const user = await ensureAuth()
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .insert({ title, description: description || null, author_id: anonymous ? null : user.id, duration_minutes: durationMinutes, poll_type: pollType, blind, delete_delay_minutes: deleteDelayMinutes })
      .select('id')
      .single()
    if (pollError) throw CError.fromError(pollError)

    const { error: optError } = await supabase
      .from('options')
      .insert(unique.map(o => ({ poll_id: poll.id, title: o.title, image: o.image || null, image_public_id: o.image_public_id || null, color: o.color || null, is_correct: o.is_correct || false })))
    if (optError) throw CError.fromError(optError)

    saveLastPoll({ id: poll.id, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes })
    return poll.id
  }

  if (pollType === 'word_cloud') {
    if (title.length < 3 || title.length > 200) throw CError.fromCode(17, 'Invalid poll data')
    const user = await ensureAuth()
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .insert({ title, description: description || null, author_id: anonymous ? null : user.id, duration_minutes: durationMinutes, poll_type: pollType, blind, delete_delay_minutes: deleteDelayMinutes })
      .select('id')
      .single()
    if (pollError) throw CError.fromError(pollError)
    saveLastPoll({ id: poll.id, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes })
    return poll.id
  }

  if (pollType === 'rating') {
    const scale = options?.ratingScale ?? 5
    if (title.length < 3 || title.length > 200) throw CError.fromCode(17, 'Invalid poll data')
    if (![5, 10].includes(scale)) throw CError.fromCode(17, 'Invalid rating scale')
    const user = await ensureAuth()
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .insert({ title, description: description || null, author_id: anonymous ? null : user.id, duration_minutes: durationMinutes, poll_type: pollType, blind, delete_delay_minutes: deleteDelayMinutes, rating_scale: scale })
      .select('id')
      .single()
    if (pollError) throw CError.fromError(pollError)
    saveLastPoll({ id: poll.id, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes })
    return poll.id
  }

  if (pollType === 'ranking') {
    options = options
      .filter(o => o.title.trim().length > 0)
      .map(o => ({ ...o, title: o.title.trim() }))
    const unique = [...new Map(options.map(o => [o.title.toLowerCase(), o])).values()]
    if (title.length < 3 || title.length > 200 || unique.length < 2) throw CError.fromCode(17, 'Invalid poll data')
    const user = await ensureAuth()
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .insert({ title, description: description || null, author_id: anonymous ? null : user.id, duration_minutes: durationMinutes, poll_type: pollType, blind, delete_delay_minutes: deleteDelayMinutes })
      .select('id')
      .single()
    if (pollError) throw CError.fromError(pollError)
    const { error: optError } = await supabase
      .from('options')
      .insert(unique.map(o => ({ poll_id: poll.id, title: o.title, image: o.image || null, image_public_id: o.image_public_id || null, color: o.color || null })))
    if (optError) throw CError.fromError(optError)
    saveLastPoll({ id: poll.id, title, createdAt: { seconds: Date.now() / 1000 }, durationMinutes })
    return poll.id
  }

  throw CError.fromCode(17, 'Invalid poll type')
}

async function getPoll (id) {
  const { data, error } = await supabase
    .from('polls')
    .select('id, title, description, created_at, closed_at, author_id, duration_minutes, poll_type, blind, delete_delay_minutes, rating_scale')
    .eq('id', id)
    .single()
  if (error || !data) throw CError.fromCode(15)
  const poll = { ...data, createdAt: { seconds: new Date(data.created_at).getTime() / 1000 }, durationMinutes: data.duration_minutes, pollType: data.poll_type, closedAt: data.closed_at || null, blind: data.blind ?? false, deleteDelayMinutes: data.delete_delay_minutes ?? null, description: data.description || null, ratingScale: data.rating_scale ?? null, imageUrl: null, explanation: null, sessionId: null }

  // fetch new columns separately — graceful fallback if migration not yet run
  const { data: extra } = await supabase
    .from('polls')
    .select('image_url, explanation, session_id')
    .eq('id', id)
    .single()
  if (extra) { poll.imageUrl = extra.image_url || null; poll.explanation = extra.explanation || null; poll.sessionId = extra.session_id || null }

  return poll
}

async function getOptions (id) {
  const user = await ensureAuth()

  const { data: opts, error } = await supabase
    .from('options')
    .select('id, title, image, color, is_correct')
    .eq('poll_id', id)
  if (error) throw CError.fromCode(15)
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
    if (error.code === '42501') throw CError.fromCode(16)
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

  const { data: votes } = await supabase
    .from('votes')
    .select('option_id')
    .eq('poll_id', id)

  return opts.map(o => ({
    ...o,
    votes: votes?.filter(v => v.option_id === o.id).length ?? 0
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
  if (fetchError || !poll) throw CError.fromCode(15)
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
  if (!trimmed || trimmed.length > 50) throw CError.fromCode(17, 'Invalid response')
  const user = await ensureAuth()
  const { error } = await supabase.from('word_responses').upsert(
    { poll_id: pollId, user_id: user.id, response: trimmed },
    { onConflict: 'poll_id,user_id' }
  )
  if (error) {
    if (error.code === '42501') throw CError.fromCode(16)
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
  // delete previous ranking then insert new one
  await supabase.from('ranking_responses').delete().eq('poll_id', pollId).eq('user_id', user.id)
  const rows = orderedOptionIds.map((optionId, i) => ({ poll_id: pollId, user_id: user.id, option_id: optionId, position: i + 1 }))
  const { error } = await supabase.from('ranking_responses').insert(rows)
  if (error) {
    if (error.code === '42501') throw CError.fromCode(16)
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
  if (!Number.isInteger(value) || value < 1 || value > 10) throw CError.fromCode(17, 'Invalid rating value')
  const user = await ensureAuth()
  const { error } = await supabase.from('rating_responses').upsert(
    { poll_id: pollId, user_id: user.id, value },
    { onConflict: 'poll_id,user_id' }
  )
  if (error) {
    if (error.code === '42501') throw CError.fromCode(16)
    throw CError.fromError(error)
  }
}

async function createQuizSession ({ title, description, questions, durationMinutes = 30, blind = false, deleteDelayMinutes = null }) {
  if (title.length < 3 || title.length > 200) throw CError.fromCode(17, 'Invalid title')
  if (!questions || questions.length < 1) throw CError.fromCode(17, 'At least one question required')
  const ALLOWED = [15, 30, 60, 360, 1440]
  // polls inside a session use the nearest allowed value — the real timer lives in quiz_sessions
  const safeDuration = ALLOWED.reduce((prev, curr) => Math.abs(curr - durationMinutes) < Math.abs(prev - durationMinutes) ? curr : prev)

  const user = await ensureAuth()

  // Create a placeholder session first to get the id for session_id FK on polls
  const { data: session, error: sessionError } = await supabase
    .from('quiz_sessions')
    .insert({ title, description: description || null, author_id: user.id, duration_minutes: safeDuration, blind, delete_delay_minutes: deleteDelayMinutes, poll_ids: [] })
    .select('id')
    .single()
  if (sessionError) throw CError.fromError(sessionError)

  const pollIds = []
  for (const q of questions) {
    const { data: poll, error: pollError } = await supabase
      .from('polls')
      .insert({ title: q.title, author_id: user.id, duration_minutes: safeDuration, poll_type: 'quiz', blind, delete_delay_minutes: deleteDelayMinutes, image_url: q.imageUrl || null, explanation: q.explanation || null, session_id: session.id })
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
  if (error || !data) throw CError.fromCode(15)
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
  // Get all votes for all questions in the session
  const { data: votes, error } = await supabase
    .from('votes')
    .select('poll_id, user_id, option_id')
    .in('poll_id', pollIds)
  if (error) return { completions: 0, avgScore: null }

  // A user completed the quiz if they voted in all questions
  const userVotes = {}
  votes?.forEach(v => {
    if (!userVotes[v.user_id]) userVotes[v.user_id] = {}
    userVotes[v.user_id][v.poll_id] = v.option_id
  })

  const completedUsers = Object.values(userVotes).filter(uv => pollIds.every(pid => uv[pid]))
  const completions = completedUsers.length

  // For avg score we need to know which options are correct per poll
  // We already have that in the questions loaded by the loader, so just return raw votes
  return { completions, userVotes }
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
  if (!data) throw new Error(`closeQuizSession: no row updated — user ${user.id} is not author of session ${sessionId}`)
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

const requestStateEnum = {
  none: 'none',
  pending: 'pending',
  success: 'success',
  error: 'error'
}

export { createPoll, getPoll, setVote, getOptions, getResults, getWordResponses, setWordResponse, getRatingResponses, setRatingResponse, getRankingResponses, setRankingResponse, closePoll, extendPoll, registerWebhook, createQuizSession, getQuizSession, getQuizSessionStats, getQuizPresenterState, setQuizPresenterState, closeQuizSession, requestStateEnum }
