/**
 *
 * @param {string} date miliseconds
 * @param {number} durationMinutes duration of the poll in minutes
 * @return {boolean} true if the poll is closed, false otherwise
 */
function isPollClosed (date, durationMinutes = 30, closedAt = null) {
  if (closedAt) return true
  const ms = date?.seconds ? date.seconds * 1000 : date
  return (Date.now() - ms) / 60000 >= durationMinutes
}

export {
  isPollClosed
}
