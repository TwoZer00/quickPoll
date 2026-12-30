import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { supabase } from '../../supabase/init'
import { getQuizPresenterState } from '../../supabase/utils'
import useQuizPresenterSync from '../../hook/useQuizPresenterSync'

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
  getQuizPresenterState: vi.fn()
}))

beforeEach(() => {
  vi.clearAllMocks()
  mockChannel.on.mockReturnThis()
  mockChannel.subscribe.mockReturnThis()
  supabase.channel.mockReturnValue(mockChannel)
})

describe('useQuizPresenterSync', () => {
  it('calls onFinish when initial state mode is finished', async () => {
    getQuizPresenterState.mockResolvedValue({ mode: 'finished' })
    const onFinish = vi.fn()
    const onAdvance = vi.fn()

    await act(async () => {
      renderHook(() => useQuizPresenterSync('session-1', 3, false, { onAdvance, onFinish }))
    })

    expect(onFinish).toHaveBeenCalledTimes(1)
    expect(onAdvance).not.toHaveBeenCalled()
  })

  it('calls onAdvance with current_index when mode is guided', async () => {
    getQuizPresenterState.mockResolvedValue({ mode: 'guided', current_index: 2 })
    const onFinish = vi.fn()
    const onAdvance = vi.fn()

    await act(async () => {
      renderHook(() => useQuizPresenterSync('session-1', 3, false, { onAdvance, onFinish }))
    })

    expect(onAdvance).toHaveBeenCalledWith(2)
    expect(onFinish).not.toHaveBeenCalled()
  })

  it('does not subscribe when alreadyDone is true', async () => {
    const onFinish = vi.fn()
    const onAdvance = vi.fn()

    await act(async () => {
      renderHook(() => useQuizPresenterSync('session-1', 3, true, { onAdvance, onFinish }))
    })

    expect(getQuizPresenterState).not.toHaveBeenCalled()
    expect(supabase.channel).not.toHaveBeenCalled()
  })

  it('removes both channels on unmount', async () => {
    getQuizPresenterState.mockResolvedValue(null)

    let unmount
    await act(async () => {
      const result = renderHook(() => useQuizPresenterSync('session-1', 3, false, { onAdvance: vi.fn(), onFinish: vi.fn() }))
      unmount = result.unmount
    })

    act(() => unmount())

    // called twice per channel (cleanup + unmount) × 2 channels = 4
    expect(supabase.removeChannel).toHaveBeenCalledTimes(4)
  })

  it('returns presenterTimeLeft null when no timed state', async () => {
    getQuizPresenterState.mockResolvedValue({ mode: 'free' })

    let result
    await act(async () => {
      result = renderHook(() => useQuizPresenterSync('session-1', 3, false, { onAdvance: vi.fn(), onFinish: vi.fn() }))
    })

    expect(result.result.current.presenterTimeLeft).toBeNull()
  })
})
