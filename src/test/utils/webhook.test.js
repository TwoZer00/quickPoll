import { describe, it, expect } from 'vitest'
import { isValidWebhookUrl } from '../../utils/webhook'

describe('isValidWebhookUrl', () => {
  it('accepts a valid public HTTPS URL', () => {
    expect(isValidWebhookUrl('https://example.com/webhook')).toBe(true)
  })

  it('rejects HTTP URLs', () => {
    expect(isValidWebhookUrl('http://example.com/webhook')).toBe(false)
  })

  it('rejects localhost', () => {
    expect(isValidWebhookUrl('https://localhost/webhook')).toBe(false)
  })

  it('rejects 127.x.x.x', () => {
    expect(isValidWebhookUrl('https://127.0.0.1/webhook')).toBe(false)
  })

  it('rejects 10.x.x.x private range', () => {
    expect(isValidWebhookUrl('https://10.0.0.1/webhook')).toBe(false)
  })

  it('rejects 192.168.x.x private range', () => {
    expect(isValidWebhookUrl('https://192.168.1.1/webhook')).toBe(false)
  })

  it('rejects 172.16.x.x private range', () => {
    expect(isValidWebhookUrl('https://172.16.0.1/webhook')).toBe(false)
  })

  it('accepts 172.15.x.x (not in private range)', () => {
    expect(isValidWebhookUrl('https://172.15.0.1/webhook')).toBe(true)
  })

  it('rejects invalid URLs', () => {
    expect(isValidWebhookUrl('not-a-url')).toBe(false)
    expect(isValidWebhookUrl('')).toBe(false)
  })
})
