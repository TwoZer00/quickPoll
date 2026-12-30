import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { supabase } from '../../supabase/init'
import useVoteCounts from '../../hook/useVoteCounts'

const mockChannel = { on: vi.fn().mockReturnThis(), subscribe: vi.fn().mockReturnThis() }

const mockFrom = vi.fn()

vi.mock('../../supabase/init', () => ({
  supabase: {
    channel: vi.fn(() => mockChannel),
    removeChannel: vi.fn(),
    from: (...args) => mockFrom(...args)
  }
}))

const makeQuery = (data) => ({
  select: vi.fn().mockReturnThis(),
  eq: vi.fn().mockResolvedValue({ data })
})

const OPTIONS = [{ id: 'a' }, { id: 'b' }]

beforeEach(() => {
  vi.clearAllMocks()
  mockChannel.on.mockReturnThis()
  mockChannel.subscribe.mockReturnThis()
  supabase.channel.mockReturnValue(mockChannel)
})

describe('useVoteCounts', () => {
  it('initializes with empty voteCounts', async () => {
    mockFrom.mockReturnValue(makeQuery([]))
    let result
    await act(async () => {
      result = renderHook(() => useVoteCounts('poll-1', OPTIONS))
    })
    expect(result.result.current.voteCounts).toEqual({ a: 0, b: 0 })
  })

  it('loads initial counts from Supabase', async () => {
    mockFrom.mockReturnValue(makeQuery([{ option_id: 'a', votes: 2 }, { option_id: 'b', votes: 1 }]))
    let result
    await act(async () => {
      result = renderHook(() => useVoteCounts('poll-1', OPTIONS))
    })
    expect(result.result.current.voteCounts).toEqual({ a: 2, b: 1 })
  })

  it('applyOptimistic increments new option and decrements old', async () => {
    mockFrom.mockReturnValue(makeQuery([{ option_id: 'a', votes: 1 }, { option_id: 'b', votes: 1 }]))
    let result
    await act(async () => {
      result = renderHook(() => useVoteCounts('poll-1', OPTIONS))
    })
    act(() => result.result.current.applyOptimistic('a', 'b'))
    expect(result.result.current.voteCounts.a).toBe(0)
    expect(result.result.current.voteCounts.b).toBe(2)
  })

  it('applyOptimistic with no oldId only increments new', async () => {
    mockFrom.mockReturnValue(makeQuery([]))
    let result
    await act(async () => {
      result = renderHook(() => useVoteCounts('poll-1', OPTIONS))
    })
    act(() => result.result.current.applyOptimistic(null, 'a'))
    expect(result.result.current.voteCounts.a).toBe(1)
  })

  it('revertOptimistic undoes applyOptimistic', async () => {
    mockFrom.mockReturnValue(makeQuery([{ option_id: 'a', votes: 1 }]))
    let result
    await act(async () => {
      result = renderHook(() => useVoteCounts('poll-1', OPTIONS))
    })
    act(() => result.result.current.applyOptimistic('a', 'b'))
    act(() => result.result.current.revertOptimistic('a', 'b'))
    expect(result.result.current.voteCounts.a).toBe(1)
    expect(result.result.current.voteCounts.b).toBe(0)
  })

  it('removes channel on unmount', async () => {
    mockFrom.mockReturnValue(makeQuery([]))
    let unmount
    await act(async () => {
      const r = renderHook(() => useVoteCounts('poll-1', OPTIONS))
      unmount = r.unmount
    })
    act(() => unmount())
    // called twice: once to clean up any existing channel before subscribing, once on unmount
    expect(supabase.removeChannel).toHaveBeenCalledTimes(2)
  })

  it('skips subscription when pollId is empty', () => {
    const { result } = renderHook(() => useVoteCounts('', OPTIONS))
    expect(supabase.channel).not.toHaveBeenCalled()
    expect(result.current.voteCounts).toEqual({})
  })
})
