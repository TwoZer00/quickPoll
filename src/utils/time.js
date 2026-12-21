/**
 * Returns a human-readable "time ago" string for a given timestamp.
 * @param {object|number|string} timestamp
 * @param {function} t - i18next t function
 */
export function timeAgo (timestamp, t) {
  const ms = timestamp?.seconds
    ? timestamp.seconds * 1000
    : typeof timestamp === 'number' ? timestamp : new Date(timestamp).getTime()
  const mins = Math.floor((Date.now() - ms) / 60000)
  if (mins < 1) return t('time.justNow')
  if (mins < 60) return t('time.minsAgo', { n: mins })
  return t('time.hoursAgo', { n: Math.floor(mins / 60) })
}

/**
 * Returns a human-readable time remaining string for an open poll.
 * Returns null if the poll is closed or no time is left.
 * @param {object} poll - { createdAt, durationMinutes, closedAt }
 * @param {function} t - i18next t function
 */
export function formatTimeRemaining (poll, t) {
  const ms = poll.createdAt?.seconds
    ? poll.createdAt.seconds * 1000
    : typeof poll.createdAt === 'number' ? poll.createdAt : new Date(poll.createdAt).getTime()
  const secsLeft = Math.max(0, poll.durationMinutes * 60 - Math.floor((Date.now() - ms) / 1000))
  if (secsLeft <= 0) return null
  if (secsLeft < 60) return t('time.secLeft', { n: secsLeft })
  if (secsLeft < 3600) return t('time.minLeft', { n: Math.floor(secsLeft / 60) })
  if (secsLeft < 86400) return t('time.hourLeft', { h: Math.floor(secsLeft / 3600), m: Math.floor((secsLeft % 3600) / 60) })
  return t('time.dayLeft', { d: Math.floor(secsLeft / 86400), h: Math.floor((secsLeft % 86400) / 3600) })
}
