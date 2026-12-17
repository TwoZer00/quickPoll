import { describe, it, expect } from 'vitest'
// tests for color utils
import { generateColorBySeed, assignColors } from '../../utils/color'

describe('generateColorBySeed', () => {
  it('returns a valid hex color', () => {
    expect(generateColorBySeed('abc123')).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('is deterministic — same seed gives same color', () => {
    expect(generateColorBySeed('seed')).toBe(generateColorBySeed('seed'))
  })

  it('different seeds produce different colors', () => {
    expect(generateColorBySeed('seed-a')).not.toBe(generateColorBySeed('seed-b'))
  })
})

describe('assignColors', () => {
  it('assigns a color to every option', () => {
    const result = assignColors([{ id: '1' }, { id: '2' }, { id: '3' }])
    result.forEach(o => expect(o.color).toMatch(/^#[0-9a-f]{6}$/))
  })

  it('preserves existing colors', () => {
    const result = assignColors([{ id: '1', color: '#ff0000' }, { id: '2' }])
    expect(result.find(o => o.id === '1').color).toBe('#ff0000')
  })

  it('returns same array length', () => {
    expect(assignColors([{ id: '1' }, { id: '2' }, { id: '3' }, { id: '4' }])).toHaveLength(4)
  })

  it('handles all options already having colors', () => {
    const options = [{ id: '1', color: '#aabbcc' }, { id: '2', color: '#112233' }]
    expect(assignColors(options)).toEqual(options)
  })

  it('assigns distinct colors to options without one', () => {
    const result = assignColors([{ id: '1' }, { id: '2' }, { id: '3' }])
    const colors = result.map(o => o.color)
    expect(new Set(colors).size).toBe(colors.length)
  })
})
