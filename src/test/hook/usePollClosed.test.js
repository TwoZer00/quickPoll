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
    const { result } = renderHook(() => usePollClosed('poll-1', false))
    expect(result.current[0]).toBe(false)
  })

  it('returns initialClosed=true and skips subscription when already closed', () => {
    const { result } = renderHook(() => usePollClosed('poll-1', true))
    expect(result.current[0]).toBe(true)
    expect(supabase.channel).not.toHaveBeenCalled()
  })

  it('subscribes to the correct channel when poll is open', () => {
    renderHook(() => usePollClosed('poll-42', false))
    expect(supabase.channel).toHaveBeenCalledWith('poll_close:poll-42')
  })

  it('sets closed=true when Realtime payload has closed_at', () => {
    let realtimeCallback
    mockChannel.on.mockImplementation((_event, _filter, cb) => { realtimeCallback = cb; return mockChannel })

    const { result } = renderHook(() => usePollClosed('poll-1', false))

    act(() => realtimeCallback({ new: { closed_at: '2024-01-01T00:00:00Z' } }))

    expect(result.current[0]).toBe(true)
  })

  it('does not set closed when payload has no closed_at', () => {
    let realtimeCallback
    mockChannel.on.mockImplementation((_event, _filter, cb) => { realtimeCallback = cb; return mockChannel })

    const { result } = renderHook(() => usePollClosed('poll-1', false))

    act(() => realtimeCallback({ new: {} }))

    expect(result.current[0]).toBe(false)
  })

  it('removes channel on unmount', () => {
    const { unmount } = renderHook(() => usePollClosed('poll-1', false))
    unmount()
    expect(supabase.removeChannel).toHaveBeenCalledTimes(1)
  })
})
