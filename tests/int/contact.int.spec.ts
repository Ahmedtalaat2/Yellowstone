import { describe, expect, it } from 'vitest'
import { contactIn, phoneKey } from '@/lib/contact'

describe('finding a booking by phone or e-mail', () => {
  it('treats the same number written in different ways as one', () => {
    for (const v of ['0501234567', '+971 50 123 4567', '00971501234567', '٠٥٠١٢٣٤٥٦٧', '(050) 123-4567']) expect(phoneKey(v)).toBe('501234567')
    expect(phoneKey('12345')).toBe('')
  })
  it('reads a phone or e-mail out of a chat message', () => {
    expect(contactIn('رقمي ٠٥٠ ١٢٣ ٤٥٦٧ شوف ميعادي')).toEqual({ phone: '501234567' })
    expect(contactIn('my number is +971-50-123-4567.')).toEqual({ phone: '501234567' })
    expect(contactIn('It is Client@Example.com, thanks')).toEqual({ email: 'client@example.com' })
  })
  it('does not take prices for phone numbers', () => {
    for (const v of ['ميزانيتي 2000000 - 3000000', 'up to 1,500,000,000', '12 500 000 درهم', 'شقة 3 غرف']) expect(contactIn(v)).toBeNull()
  })
})
