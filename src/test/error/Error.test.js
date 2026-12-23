import { describe, it, expect } from 'vitest'
// tests for CError
import CError from '../../error/Error'

describe('CError', () => {
  it('stores message and code', () => {
    const err = new CError('something failed', 15)
    expect(err.message).toBe('something failed')
    expect(err.code).toBe(15)
    expect(err).toBeInstanceOf(Error)
  })

  it('fromCode creates error with given code', () => {
    const err = CError.fromCode(16, 'poll closed')
    expect(err.code).toBe(16)
    expect(err.message).toBe('poll closed')
  })

  it('fromError copies message and code from plain error', () => {
    const source = { message: 'db error', code: '42501' }
    const err = CError.fromError(source)
    expect(err.message).toBe('db error')
    expect(err.code).toBe('42501')
    expect(err.cause).toBe(source)
  })
})
