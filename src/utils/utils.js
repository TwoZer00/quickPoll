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

/**
 * Computes per-option stats for ranking poll results.
 * @param {Array} opts - Array of option objects with `id`
 * @param {Array} responses - Array of { user_id, option_id, position }
 * @returns {Object} Map of option_id → { firstChoiceCount, avgPosition, bordaScore }
 */
function computeRankingOptionStats (opts, responses) {
  const n = opts.length
  const stats = Object.fromEntries(opts.map(o => [o.id, { firstChoiceCount: 0, positionSum: 0, voterCount: 0, bordaScore: 0 }]))
  const voters = new Set(responses.map(r => r.user_id))
  voters.forEach(userId => {
    const userResponses = responses.filter(r => r.user_id === userId).sort((a, b) => a.position - b.position)
    userResponses.forEach(({ option_id: optionId, position }) => {
      if (!stats[optionId]) return
      if (position === 1) stats[optionId].firstChoiceCount++
      stats[optionId].positionSum += position
      stats[optionId].voterCount++
      stats[optionId].bordaScore += (n - position + 1)
    })
  })
  Object.keys(stats).forEach(id => {
    const s = stats[id]
    s.avgPosition = s.voterCount > 0 ? +(s.positionSum / s.voterCount).toFixed(1) : null
  })
  return stats
}

/**
 * Computes insights from ranking poll results.
 * @param {Array} opts - Array of option objects with `id`
 * @param {Array} responses - Array of { user_id, option_id, position }
 * @param {Array} userRanking - Ordered option ids from the current user's vote
 * @returns {{ consensusLevel: 'high'|'medium'|'low', consensusScore: number, userMatchCount: number|null }}
 */
function computeRankingInsights (opts, responses, userRanking) {
  const n = opts.length
  const voters = new Set(responses.map(r => r.user_id)).size

  if (voters === 0 || n < 2) return { consensusLevel: 'low', consensusScore: 0, userMatchCount: null }

  const scores = computeBordaScores(opts, responses)
  const maxPossible = n * voters
  const minPossible = 1 * voters
  const range = maxPossible - minPossible
  const sortedScores = Object.values(scores).sort((a, b) => b - a)

  // Coefficient of variation of scores — low CV = high consensus
  const mean = sortedScores.reduce((s, v) => s + v, 0) / sortedScores.length
  const stdDev = Math.sqrt(sortedScores.reduce((s, v) => s + (v - mean) ** 2, 0) / sortedScores.length)
  const cv = mean > 0 ? stdDev / mean : 0

  const consensusLevel = cv < 0.15 ? 'low' : cv < 0.35 ? 'medium' : 'high'
  const consensusScore = range > 0 ? Math.round(((sortedScores[0] - sortedScores[sortedScores.length - 1]) / range) * 100) : 0

  let userMatchCount = null
  if (userRanking.length === n) {
    const sortedByScore = [...opts].sort((a, b) => scores[b.id] - scores[a.id])
    userMatchCount = userRanking.filter((optId, i) => sortedByScore[i]?.id === optId).length
  }

  return { consensusLevel, consensusScore, userMatchCount }
}

export {
  isPollClosed,
  computeBordaScores,
  computeRankingInsights,
  computeRankingOptionStats
}
