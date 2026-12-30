import { describe, it, expect } from 'vitest'
import { isPollClosed, computeBordaScores, computeRankingInsights, computeRankingOptionStats } from '../../utils/utils'

describe('isPollClosed', () => {
  it('returns false when poll is still open', () => {
    expect(isPollClosed(Date.now(), 30)).toBe(false)
  })

  it('returns true when poll has expired', () => {
    expect(isPollClosed(Date.now() - 31 * 60 * 1000, 30)).toBe(true)
  })

  it('returns true exactly at the boundary', () => {
    expect(isPollClosed(Date.now() - 30 * 60 * 1000, 30)).toBe(true)
  })

  it('accepts { seconds } object format', () => {
    const past = { seconds: (Date.now() - 31 * 60 * 1000) / 1000 }
    expect(isPollClosed(past, 30)).toBe(true)
  })

  it('uses 30 min as default duration', () => {
    expect(isPollClosed(Date.now() - 31 * 60 * 1000)).toBe(true)
  })

  it('respects custom duration (1440 min)', () => {
    expect(isPollClosed(Date.now() - 60 * 60 * 1000, 1440)).toBe(false)
  })

  it('returns true immediately when closedAt is set', () => {
    expect(isPollClosed(Date.now(), 1440, '2024-01-01T00:00:00Z')).toBe(true)
  })
})

describe('computeBordaScores', () => {
  const opts = [
    { id: 'a' },
    { id: 'b' },
    { id: 'c' }
  ]

  it('returns zero scores when no responses', () => {
    const scores = computeBordaScores(opts, [])
    expect(scores).toEqual({ a: 0, b: 0, c: 0 })
  })

  it('scores correctly for a single voter ranking a > b > c', () => {
    const responses = [
      { user_id: 'u1', option_id: 'a', position: 1 },
      { user_id: 'u1', option_id: 'b', position: 2 },
      { user_id: 'u1', option_id: 'c', position: 3 }
    ]
    const scores = computeBordaScores(opts, responses)
    expect(scores.a).toBe(3)
    expect(scores.b).toBe(2)
    expect(scores.c).toBe(1)
  })

  it('aggregates scores from multiple voters', () => {
    const responses = [
      { user_id: 'u1', option_id: 'a', position: 1 },
      { user_id: 'u1', option_id: 'b', position: 2 },
      { user_id: 'u1', option_id: 'c', position: 3 },
      { user_id: 'u2', option_id: 'c', position: 1 },
      { user_id: 'u2', option_id: 'a', position: 2 },
      { user_id: 'u2', option_id: 'b', position: 3 }
    ]
    const scores = computeBordaScores(opts, responses)
    expect(scores.a).toBe(3 + 2) // 5
    expect(scores.b).toBe(2 + 1) // 3
    expect(scores.c).toBe(1 + 3) // 4
  })

  it('ignores unknown option_ids', () => {
    const responses = [
      { user_id: 'u1', option_id: 'unknown', position: 1 }
    ]
    const scores = computeBordaScores(opts, responses)
    expect(scores).toEqual({ a: 0, b: 0, c: 0 })
  })
})

const THREE_OPTS = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
const TWO_VOTERS = [
  { user_id: 'u1', option_id: 'a', position: 1 },
  { user_id: 'u1', option_id: 'b', position: 2 },
  { user_id: 'u1', option_id: 'c', position: 3 },
  { user_id: 'u2', option_id: 'a', position: 1 },
  { user_id: 'u2', option_id: 'b', position: 2 },
  { user_id: 'u2', option_id: 'c', position: 3 }
]

describe('computeRankingOptionStats', () => {
  it('returns zero stats when no responses', () => {
    const stats = computeRankingOptionStats(THREE_OPTS, [])
    expect(stats.a.firstChoiceCount).toBe(0)
    expect(stats.a.avgPosition).toBeNull()
    expect(stats.a.bordaScore).toBe(0)
  })

  it('counts firstChoiceCount correctly', () => {
    const stats = computeRankingOptionStats(THREE_OPTS, TWO_VOTERS)
    expect(stats.a.firstChoiceCount).toBe(2)
    expect(stats.b.firstChoiceCount).toBe(0)
    expect(stats.c.firstChoiceCount).toBe(0)
  })

  it('computes avgPosition correctly', () => {
    const stats = computeRankingOptionStats(THREE_OPTS, TWO_VOTERS)
    expect(stats.a.avgPosition).toBe(1.0)
    expect(stats.b.avgPosition).toBe(2.0)
    expect(stats.c.avgPosition).toBe(3.0)
  })

  it('computes bordaScore correctly', () => {
    const stats = computeRankingOptionStats(THREE_OPTS, TWO_VOTERS)
    expect(stats.a.bordaScore).toBe(6) // (3-1+1)*2 = 6
    expect(stats.b.bordaScore).toBe(4) // (3-2+1)*2 = 4
    expect(stats.c.bordaScore).toBe(2) // (3-3+1)*2 = 2
  })

  it('handles split votes — avgPosition reflects disagreement', () => {
    const responses = [
      { user_id: 'u1', option_id: 'a', position: 1 },
      { user_id: 'u1', option_id: 'b', position: 2 },
      { user_id: 'u1', option_id: 'c', position: 3 },
      { user_id: 'u2', option_id: 'c', position: 1 },
      { user_id: 'u2', option_id: 'b', position: 2 },
      { user_id: 'u2', option_id: 'a', position: 3 }
    ]
    const stats = computeRankingOptionStats(THREE_OPTS, responses)
    expect(stats.a.avgPosition).toBe(2.0)
    expect(stats.b.avgPosition).toBe(2.0)
    expect(stats.c.avgPosition).toBe(2.0)
    expect(stats.a.firstChoiceCount).toBe(1)
    expect(stats.c.firstChoiceCount).toBe(1)
  })
})

describe('computeRankingInsights', () => {
  it('returns low consensus and null userMatchCount when no responses', () => {
    const result = computeRankingInsights(THREE_OPTS, [], [])
    expect(result.consensusLevel).toBe('low')
    expect(result.userMatchCount).toBeNull()
  })

  it('returns high consensus when all voters agree', () => {
    const result = computeRankingInsights(THREE_OPTS, TWO_VOTERS, [])
    expect(result.consensusLevel).toBe('high')
  })

  it('returns null userMatchCount when userRanking length differs from opts', () => {
    const result = computeRankingInsights(THREE_OPTS, TWO_VOTERS, ['a'])
    expect(result.userMatchCount).toBeNull()
  })

  it('counts perfect match correctly', () => {
    const result = computeRankingInsights(THREE_OPTS, TWO_VOTERS, ['a', 'b', 'c'])
    expect(result.userMatchCount).toBe(3)
  })

  it('counts zero matches correctly', () => {
    const result = computeRankingInsights(THREE_OPTS, TWO_VOTERS, ['c', 'b', 'a'])
    expect(result.userMatchCount).toBe(1) // b matches position 2
  })

  it('returns consensusScore as a number between 0 and 100', () => {
    const result = computeRankingInsights(THREE_OPTS, TWO_VOTERS, [])
    expect(result.consensusScore).toBeGreaterThanOrEqual(0)
    expect(result.consensusScore).toBeLessThanOrEqual(100)
  })
})
