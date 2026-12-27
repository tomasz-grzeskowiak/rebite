import { describe, expect, it } from 'vitest'
import { authMessage } from './auth'

const coded = (code: string) => Object.assign(new Error('raw message'), { code })

describe('authMessage', () => {
  it('points people without a password to the email link', () => {
    expect(authMessage(coded('invalid_credentials'), 'x')).toMatch(/email link/)
  })
  it('explains the email limit', () => {
    expect(authMessage(coded('over_email_send_rate_limit'), 'x')).toMatch(/this hour/)
  })
  it('falls back to the original message, then to ours', () => {
    expect(authMessage(coded('something_new'), 'x')).toBe('raw message')
    expect(authMessage(null, 'Try again.')).toBe('Try again.')
  })
})
