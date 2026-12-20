const KEY = 'lastPolls'
const MAX = 20

export function getLastPolls () {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(parsed) ? parsed : []
  } catch {
    localStorage.removeItem(KEY)
    return []
  }
}

export function saveLastPoll (poll) {
  const polls = getLastPolls().filter(p => p.id !== poll.id)
  polls.unshift(poll)
  localStorage.setItem(KEY, JSON.stringify(polls.slice(0, MAX)))
}
