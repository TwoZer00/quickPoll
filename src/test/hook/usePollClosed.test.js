import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { supabase } from '../../supabase/init'
import usePollClosed from '../../hook/usePollClosed'

const mockChannel = { on: vi.fn().mockReturnThis(), subscribe: vi.fn().mockReturnThis() }

vi.mock('../../supabase/init', () => ({
  supabase: { channel: vi.fn(() => mockChannel), removeChannel: vi.fn() }
}))

beforeEach(() => {
  vi.clearAllMocks()
  mockChannel.on.mockReturnThis()
  mockChannel.subscribe.mockReturnThis()
  supabase.channel.mockReturnValue(mockChannel)
})

describe('usePollClosed', () => {
  it('returns initialClosed=false when poll is open', () => {
    const { result } = renderHook(() => usePollClosed('poll-1', false, 30))
    expect(result.current.closed).toBe(false)
  })

  it('returns initialDurationMinutes', () => {
    const { result } = renderHook(() => usePollClosed('poll-1', false, 45))
    expect(result.current.durationMinutes).toBe(45)
  })

  it('returns initialClosed=true and skips subscription when already closed', () => {
    const { result } = renderHook(() => usePollClosed('poll-1', true, 30))
    expect(result.current.closed).toBe(true)
    expect(supabase.channel).not.toHaveBeenCalled()
  })

  it('subscribes to the correct channel when poll is open', () => {
    renderHook(() => usePollClosed('poll-42', false, 30))
    expect(supabase.channel).toHaveBeenCalledWith('poll_close:poll-42')
  })

  it('sets closed=true when Realtime payload has closed_at', () => {
    let realtimeCallback
    mockChannel.on.mockImplementation((_event, _filter, cb) => { realtimeCallback = cb; return mockChannel })

    const { result } = renderHook(() => usePollClosed('poll-1', false, 30))
    act(() => realtimeCallback({ new: { closed_at: '2024-01-01T00:00:00Z' } }))

    expect(result.current.closed).toBe(true)
  })

  it('updates durationMinutes when Realtime payload has duration_minutes', () => {
    let realtimeCallback
    mockChannel.on.mockImplementation((_event, _filter, cb) => { realtimeCallback = cb; return mockChannel })

    const { result } = renderHook(() => usePollClosed('poll-1', false, 30))
    act(() => realtimeCallback({ new: { duration_minutes: 60 } }))

    expect(result.current.durationMinutes).toBe(60)
    expect(result.current.closed).toBe(false)
  })

  it('calls onExtended when duration_minutes changes', () => {
    let realtimeCallback
    mockChannel.on.mockImplementation((_event, _filter, cb) => { realtimeCallback = cb; return mockChannel })
    const onExtended = vi.fn()

    renderHook(() => usePollClosed('poll-1', false, 30, onExtended))
    act(() => realtimeCallback({ new: { duration_minutes: 60 } }))

    expect(onExtended).toHaveBeenCalledTimes(1)
  })

  it('does not call onExtended when payload has closed_at', () => {
    let realtimeCallback
    mockChannel.on.mockImplementation((_event, _filter, cb) => { realtimeCallback = cb; return mockChannel })
    const onExtended = vi.fn()

    renderHook(() => usePollClosed('poll-1', false, 30, onExtended))
    act(() => realtimeCallback({ new: { closed_at: '2024-01-01T00:00:00Z' } }))

    expect(onExtended).not.toHaveBeenCalled()
  })

  it('removes channel on unmount', () => {
    const { unmount } = renderHook(() => usePollClosed('poll-1', false, 30))
    unmount()
    // called twice: once to clean up any existing channel before subscribing, once on unmount
    expect(supabase.removeChannel).toHaveBeenCalledTimes(2)
  })
})
