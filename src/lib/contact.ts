/** Arabic and Persian digits → 0-9. */
export const latinDigits = (v: string) => v.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0))

/** Same person, however the number is typed: 050 123 4567 = +971 50 123 4567 = 00971501234567. Empty when too short to be a number. */
export const phoneKey = (v?: string | null) => { const d = latinDigits(String(v || '')).replace(/\D/g, ''); return d.length >= 9 ? d.slice(-9) : '' }
export const emailKey = (v?: string | null) => String(v || '').trim().toLowerCase()

export type Contact = { phone?: string; email?: string }
/** The phone or e-mail written in a chat message. Prices are not numbers to call: a phone has 9 digits or more, with at most one space or dash between them. */
export function contactIn(text: string): Contact | null {
  const t = latinDigits(text)
  const email = t.match(/[^\s@<>"(),;:]{1,64}@[^\s@<>"(),;:]{1,190}\.[a-z]{2,24}/i)?.[0]
  if (email) return { email: emailKey(email) }
  const phone = t.match(/(?<![\d.,])\+?\d(?:[ ()-]{0,2}\d){8,14}(?![\d,]|\.\d)/)?.[0]
  return phone ? { phone: phoneKey(phone) } : null
}
