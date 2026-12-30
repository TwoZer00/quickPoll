import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import useTimeRemaining from '../../hook/useTimeRemaining'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

describe('useTimeRemaining', () => {
  it('returns undefined before first calculation', () => {
    const { result } = renderHook(() => useTimeRemaining(null, 30, vi.fn()))
    expect(result.current).toBeUndefined()
  })

  it('calculates remaining seconds correctly', () => {
    const now = Date.now()
    const createdAtMs = now - 5 * 60 * 1000 // 5 minutes ago
    const { result } = renderHook(() => useTimeRemaining(createdAtMs, 30, vi.fn()))
    // 30min - 5min = 25min = 1500s (±1s tolerance)
    expect(result.current).toBeGreaterThanOrEqual(1499)
    expect(result.current).toBeLessThanOrEqual(1501)
  })

  it('returns 0 when poll is already expired', () => {
    const createdAtMs = Date.now() - 60 * 60 * 1000 // 1 hour ago
    const { result } = renderHook(() => useTimeRemaining(createdAtMs, 30, vi.fn()))
    expect(result.current).toBe(0)
  })

  it('calls onExpire when timer reaches 0', () => {
    const onExpire = vi.fn()
    const createdAtMs = Date.now() - (30 * 60 - 2) * 1000 // 2 seconds left
    renderHook(() => useTimeRemaining(createdAtMs, 30, onExpire))

    act(() => { vi.advanceTimersByTime(3000) })

    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('calls onExpire immediately if already expired', () => {
    const onExpire = vi.fn()
    const createdAtMs = Date.now() - 60 * 60 * 1000
    renderHook(() => useTimeRemaining(createdAtMs, 30, onExpire))
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('decrements every second', () => {
    const createdAtMs = Date.now() - (30 * 60 - 10) * 1000 // 10 seconds left
    const { result } = renderHook(() => useTimeRemaining(createdAtMs, 30, vi.fn()))
    const initial = result.current

    act(() => { vi.advanceTimersByTime(3000) })

    expect(result.current).toBe(initial - 3)
  })

  it('restarts timer when durationMinutes changes', () => {
    const createdAtMs = Date.now() - 5 * 60 * 1000 // 5 min ago
    const { result, rerender } = renderHook(
      ({ duration }) => useTimeRemaining(createdAtMs, duration, vi.fn()),
      { initialProps: { duration: 30 } }
    )
    const before = result.current // ~25min left

    rerender({ duration: 60 })
    // ~55min left now
    expect(result.current).toBeGreaterThan(before)
  })
})
