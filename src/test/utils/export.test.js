import { describe, it, expect, vi, beforeEach } from 'vitest'
import { exportCSV, exportWordCloudCSV, exportRatingCSV, exportRankingCSV, exportQuizSessionCSV } from '../../utils/export'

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

describe('exportWordCloudCSV', () => {
  it('counts and sorts words by frequency', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    const responses = [
      { response: 'hello' },
      { response: 'world' },
      { response: 'hello' }
    ]
    exportWordCloudCSV('Cloud', responses)
    expect(capturedContent).toContain('"hello","2","67%"')
    expect(capturedContent).toContain('"world","1","33%"')
    expect(capturedContent).toContain('"Total","3","100%"')
  })

  it('normalizes to lowercase and trims whitespace', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    exportWordCloudCSV('Cloud', [{ response: '  Hello  ' }, { response: 'HELLO' }])
    expect(capturedContent).toContain('"hello","2"')
  })

  it('ignores empty responses', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    exportWordCloudCSV('Cloud', [{ response: '' }, { response: '   ' }, { response: 'ok' }])
    expect(capturedContent).toContain('"ok","1"')
    expect(capturedContent).not.toContain('"",')
  })
})

describe('exportRatingCSV', () => {
  it('generates correct distribution for 5-star scale', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    const responses = [{ value: 5 }, { value: 5 }, { value: 3 }]
    exportRatingCSV('Rating', responses, 5)
    expect(capturedContent).toContain('"5","2","67%"')
    expect(capturedContent).toContain('"3","1","33%"')
    expect(capturedContent).toContain('"Average","4.33"')
  })

  it('handles zero responses without errors', () => {
    expect(() => exportRatingCSV('Empty', [], 5)).not.toThrow()
  })

  it('includes Total row', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    exportRatingCSV('Rating', [{ value: 1 }], 5)
    expect(capturedContent).toContain('"Total","1","100%"')
  })
})

describe('exportRankingCSV', () => {
  const opts = [{ id: 'a', title: 'Alpha' }, { id: 'b', title: 'Beta' }, { id: 'c', title: 'Gamma' }]
  const responses = [
    { user_id: 'u1', option_id: 'a', position: 1 },
    { user_id: 'u1', option_id: 'b', position: 2 },
    { user_id: 'u1', option_id: 'c', position: 3 }
  ]

  it('sorts options by Borda score descending', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    exportRankingCSV('Ranking', opts, responses)
    const lines = capturedContent.split('\n')
    expect(lines[1]).toContain('"Alpha"') // rank 1
    expect(lines[2]).toContain('"Beta"') // rank 2
    expect(lines[3]).toContain('"Gamma"') // rank 3
  })

  it('includes Total voters row', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    exportRankingCSV('Ranking', opts, responses)
    expect(capturedContent).toContain('"Total voters","1"')
  })
})

describe('exportQuizSessionCSV', () => {
  const questions = [
    {
      id: 'q1',
      title: 'Q1',
      options: [
        { id: 'o1', title: 'Correct', is_correct: true },
        { id: 'o2', title: 'Wrong', is_correct: false }
      ]
    }
  ]
  const userVotes = {
    u1: { q1: 'o1' },
    u2: { q1: 'o1' },
    u3: { q1: 'o2' }
  }

  it('counts votes per option correctly', () => {
    let capturedContent
    global.Blob = class {
      constructor (parts) { capturedContent = parts[0] }
    }
    exportQuizSessionCSV('Quiz', questions, userVotes)
    expect(capturedContent).toContain('"Correct","2","67%","Yes"')
    expect(capturedContent).toContain('"Wrong","1","33%","No"')
  })

  it('handles questions with no votes', () => {
    expect(() => exportQuizSessionCSV('Quiz', questions, {})).not.toThrow()
  })
})
