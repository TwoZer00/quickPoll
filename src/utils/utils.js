import dayjs from 'dayjs'
/**
 *
 * @param {string} date miliseconds
 * @param {number} durationMinutes duration of the poll in minutes
 * @return {boolean} true if the poll is closed, false otherwise
 */
function isPollClosed (date, durationMinutes = 30) {
  const ms = date?.seconds ? date.seconds * 1000 : date
  return dayjs().diff(dayjs(ms), 'm') >= durationMinutes
}

export {
  isPollClosed
}
