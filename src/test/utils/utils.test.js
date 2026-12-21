import { describe, it, expect } from 'vitest'
import { isPollClosed, computeBordaScores } from '../../utils/utils'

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
