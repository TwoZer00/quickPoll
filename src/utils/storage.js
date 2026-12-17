const KEY = 'lastPolls'
const MAX = 20

export function getLastPolls () {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || []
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
