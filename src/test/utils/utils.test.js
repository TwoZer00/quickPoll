import { describe, it, expect } from 'vitest'
import { isPollClosed } from '../../utils/utils'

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
