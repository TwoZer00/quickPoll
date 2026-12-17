import { describe, it, expect, beforeEach } from 'vitest'
import { getLastPolls, saveLastPoll } from '../../utils/storage'

const MOCK_POLL = { id: 'abc', title: 'Test Poll', createdAt: { seconds: 1000 }, durationMinutes: 30 }

beforeEach(() => localStorage.clear())

describe('getLastPolls', () => {
  it('returns empty array when nothing stored', () => {
    expect(getLastPolls()).toEqual([])
  })

  it('returns stored polls', () => {
    localStorage.setItem('lastPolls', JSON.stringify([MOCK_POLL]))
    expect(getLastPolls()).toEqual([MOCK_POLL])
  })

  it('returns empty array and clears key on invalid JSON', () => {
    localStorage.setItem('lastPolls', 'not-json')
    expect(getLastPolls()).toEqual([])
    expect(localStorage.getItem('lastPolls')).toBeNull()
  })
})

describe('saveLastPoll', () => {
  it('saves a new poll at the front', () => {
    saveLastPoll(MOCK_POLL)
    expect(getLastPolls()[0]).toEqual(MOCK_POLL)
  })

  it('deduplicates by id — moves existing poll to front', () => {
    const updated = { ...MOCK_POLL, title: 'Updated' }
    saveLastPoll(MOCK_POLL)
    saveLastPoll(updated)
    const polls = getLastPolls()
    expect(polls).toHaveLength(1)
    expect(polls[0].title).toBe('Updated')
  })

  it('keeps at most 20 polls', () => {
    for (let i = 0; i < 25; i++) {
      saveLastPoll({ id: `id-${i}`, title: `Poll ${i}`, createdAt: { seconds: i }, durationMinutes: 30 })
    }
    expect(getLastPolls()).toHaveLength(20)
  })

  it('most recent poll is first', () => {
    saveLastPoll({ ...MOCK_POLL, id: 'first' })
    saveLastPoll({ ...MOCK_POLL, id: 'second' })
    expect(getLastPolls()[0].id).toBe('second')
  })
})
