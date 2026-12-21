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

/**
 * Computes Borda count scores for ranking poll options.
 * @param {Array} opts - Array of option objects with `id`
 * @param {Array} responses - Array of { user_id, option_id, position }
 * @returns {Object} Map of option_id → score
 */
function computeBordaScores (opts, responses) {
  const n = opts.length
  const scores = Object.fromEntries(opts.map(o => [o.id, 0]))
  const voters = new Set(responses.map(r => r.user_id))
  voters.forEach(userId => {
    responses
      .filter(r => r.user_id === userId)
      .sort((a, b) => a.position - b.position)
      .forEach(({ option_id: optionId, position }) => {
        if (scores[optionId] !== undefined) scores[optionId] += (n - position + 1)
      })
  })
  return scores
}

export {
  isPollClosed,
  computeBordaScores
}
