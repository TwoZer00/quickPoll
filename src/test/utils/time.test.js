import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { timeAgo, formatTimeRemaining } from '../../utils/time'

const t = (key, opts) => {
  if (key === 'time.justNow') return 'just now'
  if (key === 'time.minsAgo') return `${opts.n}m ago`
  if (key === 'time.hoursAgo') return `${opts.n}h ago`
  if (key === 'time.secLeft') return `${opts.n}s left`
  if (key === 'time.minLeft') return `${opts.n}m left`
  if (key === 'time.hourLeft') return `${opts.h}h ${opts.m}m left`
  if (key === 'time.dayLeft') return `${opts.d}d ${opts.h}h left`
  return key
}

describe('timeAgo', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('returns justNow for < 1 min', () => {
    vi.setSystemTime(new Date('2024-01-01T12:00:30Z'))
    const ts = { seconds: new Date('2024-01-01T12:00:00Z').getTime() / 1000 }
    expect(timeAgo(ts, t)).toBe('just now')
  })

  it('returns minsAgo for < 1 hour', () => {
    vi.setSystemTime(new Date('2024-01-01T12:15:00Z'))
    const ts = { seconds: new Date('2024-01-01T12:00:00Z').getTime() / 1000 }
    expect(timeAgo(ts, t)).toBe('15m ago')
  })

  it('returns hoursAgo for >= 1 hour', () => {
    vi.setSystemTime(new Date('2024-01-01T14:00:00Z'))
    const ts = { seconds: new Date('2024-01-01T12:00:00Z').getTime() / 1000 }
    expect(timeAgo(ts, t)).toBe('2h ago')
  })

  it('accepts numeric timestamp', () => {
    vi.setSystemTime(new Date('2024-01-01T12:05:00Z'))
    const ts = new Date('2024-01-01T12:00:00Z').getTime()
    expect(timeAgo(ts, t)).toBe('5m ago')
  })
})

describe('formatTimeRemaining', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('returns null when no time left', () => {
    vi.setSystemTime(new Date('2024-01-01T13:00:00Z'))
    const poll = { createdAt: { seconds: new Date('2024-01-01T12:00:00Z').getTime() / 1000 }, durationMinutes: 30 }
    expect(formatTimeRemaining(poll, t)).toBeNull()
  })

  it('returns seconds when < 1 min left', () => {
    vi.setSystemTime(new Date('2024-01-01T12:29:45Z'))
    const poll = { createdAt: { seconds: new Date('2024-01-01T12:00:00Z').getTime() / 1000 }, durationMinutes: 30 }
    expect(formatTimeRemaining(poll, t)).toBe('15s left')
  })

  it('returns minutes when < 1 hour left', () => {
    vi.setSystemTime(new Date('2024-01-01T12:15:00Z'))
    const poll = { createdAt: { seconds: new Date('2024-01-01T12:00:00Z').getTime() / 1000 }, durationMinutes: 30 }
    expect(formatTimeRemaining(poll, t)).toBe('15m left')
  })

  it('returns hours when < 1 day left', () => {
    vi.setSystemTime(new Date('2024-01-01T12:00:00Z'))
    const poll = { createdAt: { seconds: new Date('2024-01-01T10:00:00Z').getTime() / 1000 }, durationMinutes: 180 }
    expect(formatTimeRemaining(poll, t)).toBe('1h 0m left')
  })

  it('returns days when >= 1 day left', () => {
    vi.setSystemTime(new Date('2024-01-01T12:00:00Z'))
    const poll = { createdAt: { seconds: new Date('2024-01-01T12:00:00Z').getTime() / 1000 }, durationMinutes: 1440 + 60 }
    expect(formatTimeRemaining(poll, t)).toBe('1d 1h left')
  })
})
