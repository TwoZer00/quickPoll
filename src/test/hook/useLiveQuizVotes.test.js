import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { supabase } from '../../supabase/init'
import { getVotesByPollIds } from '../../supabase/utils'
import useLiveQuizVotes from '../../hook/useLiveQuizVotes'

const mockChannel = {
  on: vi.fn().mockReturnThis(),
  subscribe: vi.fn().mockReturnThis()
}

vi.mock('../../supabase/init', () => ({
  supabase: {
    channel: vi.fn(() => mockChannel),
    removeChannel: vi.fn()
  }
}))

vi.mock('../../supabase/utils', () => ({
  getVotesByPollIds: vi.fn()
}))

beforeEach(() => {
  vi.clearAllMocks()
  mockChannel.on.mockReturnThis()
  mockChannel.subscribe.mockReturnThis()
  supabase.channel.mockReturnValue(mockChannel)
})

describe('useLiveQuizVotes', () => {
  it('returns initialVotes immediately', () => {
    const initial = { 'user-1': { 'poll-1': 'opt-a' } }
    const { result } = renderHook(() => useLiveQuizVotes(['poll-1'], initial))
    expect(result.current).toEqual(initial)
  })

  it('subscribes one channel per pollId', async () => {
    getVotesByPollIds.mockResolvedValue({})

    await act(async () => {
      renderHook(() => useLiveQuizVotes(['poll-1', 'poll-2'], {}))
    })

    expect(supabase.channel).toHaveBeenCalledTimes(2)
    expect(supabase.channel).toHaveBeenCalledWith('present_votes:poll-1')
    expect(supabase.channel).toHaveBeenCalledWith('present_votes:poll-2')
  })

  it('removes all channels on unmount', async () => {
    getVotesByPollIds.mockResolvedValue({})

    let unmount
    await act(async () => {
      const result = renderHook(() => useLiveQuizVotes(['poll-1', 'poll-2'], {}))
      unmount = result.unmount
    })

    act(() => unmount())

    expect(supabase.removeChannel).toHaveBeenCalledTimes(2)
  })

  it('does not subscribe when pollIds is empty', () => {
    const { result } = renderHook(() => useLiveQuizVotes([], {}))
    expect(supabase.channel).not.toHaveBeenCalled()
    expect(result.current).toEqual({})
  })
})
