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

  if (pollType === 'multiple_choice') {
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

  throw CError.fromCode(17, 'Invalid poll type')
}

async function getPoll (id) {
  const { data, error } = await supabase
    .from('polls')
    .select('id, title, description, created_at, closed_at, author_id, duration_minutes, poll_type, blind, delete_delay_minutes')
    .eq('id', id)
    .single()
  if (error || !data) throw CError.fromCode(15)
  const poll = { ...data, createdAt: { seconds: new Date(data.created_at).getTime() / 1000 }, durationMinutes: data.duration_minutes, pollType: data.poll_type, closedAt: data.closed_at || null, blind: data.blind ?? false, deleteDelayMinutes: data.delete_delay_minutes ?? null, description: data.description || null }
  return poll
}

async function getOptions (id) {
  const user = await ensureAuth()

  const { data: opts, error } = await supabase
    .from('options')
    .select('id, title, image, color')
    .eq('poll_id', id)
  if (error || !opts?.length) throw CError.fromCode(15)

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
    .select('id, title, image, color')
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

export { createPoll, getPoll, setVote, getOptions, getResults, getWordResponses, setWordResponse, closePoll, extendPoll, registerWebhook, requestStateEnum }
