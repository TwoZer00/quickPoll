import { describe, it, expect, vi, beforeEach } from 'vitest'
import { exportCSV } from '../../utils/export'

const OPTIONS = [
  { id: '1', title: 'Option A' },
  { id: '2', title: 'Option B' }
]
const VOTE_COUNTS = { 1: 3, 2: 1 }

beforeEach(() => {
  global.URL.createObjectURL = vi.fn(() => 'blob:mock')
  global.URL.revokeObjectURL = vi.fn()
  vi.spyOn(document, 'createElement').mockReturnValue({ href: '', download: '', click: vi.fn() })
})

describe('exportCSV', () => {
  it('triggers a download without throwing', () => {
    expect(() => exportCSV('My Poll', OPTIONS, VOTE_COUNTS)).not.toThrow()
  })

  it('generates correct CSV content', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    exportCSV('My Poll', OPTIONS, VOTE_COUNTS)
    expect(capturedContent).toContain('"Option A","3","75%"')
    expect(capturedContent).toContain('"Option B","1","25%"')
    expect(capturedContent).toContain('"Total","4","100%"')
  })

  it('handles zero votes without division errors', () => {
    expect(() => exportCSV('Empty Poll', OPTIONS, { 1: 0, 2: 0 })).not.toThrow()
  })

  it('escapes double quotes in option titles', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    const opts = [{ id: '1', title: 'Say "hello"' }, { id: '2', title: 'B' }]
    exportCSV('Poll', opts, { 1: 1, 2: 0 })
    expect(capturedContent).toContain('"Say ""hello"""')
  })
})
