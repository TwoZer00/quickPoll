import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { closePoll, extendPoll } from '../../supabase/utils'
import { getLastPolls } from '../../utils/storage'
import usePollControls from '../../hook/usePollControls'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k) => k })
}))

vi.mock('../../supabase/utils', () => ({
  closePoll: vi.fn(),
  extendPoll: vi.fn()
}))

vi.mock('../../utils/storage', () => ({
  getLastPolls: vi.fn(() => []),
  saveLastPoll: vi.fn()
}))

beforeEach(() => vi.clearAllMocks())

describe('usePollControls', () => {
  it('initializes with dialogs closed', () => {
    const { result } = renderHook(() => usePollControls('poll-1', {}))
    expect(result.current.confirmClose).toBe(false)
    expect(result.current.confirmExtend).toBe(false)
  })

  it('setConfirmClose opens the close dialog', () => {
    const { result } = renderHook(() => usePollControls('poll-1', {}))
    act(() => result.current.setConfirmClose(true))
    expect(result.current.confirmClose).toBe(true)
  })

  it('handleClosePoll calls closePoll and onClose callback', async () => {
    closePoll.mockResolvedValue()
    const onClose = vi.fn()
    const setMessage = vi.fn()
    const { result } = renderHook(() => usePollControls('poll-1', { onClose, setMessage }))

    await act(async () => result.current.handleClosePoll())

    expect(closePoll).toHaveBeenCalledWith('poll-1')
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(setMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'info' }))
    expect(result.current.confirmClose).toBe(false)
  })

  it('handleClosePoll updates localStorage when poll exists in history', async () => {
    const { saveLastPoll } = await import('../../utils/storage')
    closePoll.mockResolvedValue()
    getLastPolls.mockReturnValue([{ id: 'poll-1', title: 'Test' }])

    const { result } = renderHook(() => usePollControls('poll-1', { setMessage: vi.fn() }))
    await act(async () => result.current.handleClosePoll())

    expect(saveLastPoll).toHaveBeenCalledWith(expect.objectContaining({ id: 'poll-1', closedAt: expect.any(String) }))
  })

  it('handleClosePoll calls setMessage with error on failure', async () => {
    closePoll.mockRejectedValue(new Error('permission denied'))
    const setMessage = vi.fn()
    const { result } = renderHook(() => usePollControls('poll-1', { setMessage }))

    await act(async () => result.current.handleClosePoll())

    expect(setMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error', message: 'permission denied' }))
  })

  it('handleExtendPoll calls extendPoll and onExtend callback', async () => {
    extendPoll.mockResolvedValue()
    const onExtend = vi.fn()
    const setMessage = vi.fn()
    const { result } = renderHook(() => usePollControls('poll-1', { onExtend, setMessage }))

    await act(async () => result.current.handleExtendPoll(30))

    expect(extendPoll).toHaveBeenCalledWith('poll-1', 30)
    expect(onExtend).toHaveBeenCalledWith(30)
    expect(setMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'success' }))
    expect(result.current.confirmExtend).toBe(false)
  })

  it('handleExtendPoll calls setMessage with error on failure', async () => {
    extendPoll.mockRejectedValue(new Error('extend failed'))
    const setMessage = vi.fn()
    const { result } = renderHook(() => usePollControls('poll-1', { setMessage }))

    await act(async () => result.current.handleExtendPoll(15))

    expect(setMessage).toHaveBeenCalledWith(expect.objectContaining({ severity: 'error', message: 'extend failed' }))
  })
})
