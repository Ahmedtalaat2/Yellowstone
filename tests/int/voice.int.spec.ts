import { describe, expect, it } from 'vitest'
import { bookUi, uiLang, uiLocale } from '@/lib/i18n-chat'
import { answerSigned, audioExt, signAnswer } from '@/lib/voice'

describe('voice', () => {
  it('reads aloud only answers the chat signed', () => {
    const sig = signAnswer('أهلاً')
    expect(answerSigned('أهلاً', sig)).toBe(true)
    expect(answerSigned('نص تاني', sig)).toBe(false)
    expect(answerSigned('أهلاً', '')).toBe(false)
  })
  it('accepts only recordings', () => {
    expect(audioExt('audio/webm;codecs=opus')).toBe('webm')
    expect(audioExt('text/html')).toBeUndefined()
  })
})
describe('booking language', () => {
  it('has every text in every language, and falls back to English', () => {
    for (const l of ['ar', 'en', 'ru', 'zh', 'hi', 'ur', 'fa', 'fr', 'de', 'es', 'tr', 'it']) {
      expect(uiLang(l)).toBe(l)
      expect(Object.values(bookUi(l)).every((v) => typeof v === 'string' && v.length > 0)).toBe(true)
      expect(new Intl.DateTimeFormat(uiLocale(l), { hour: 'numeric', minute: '2-digit' }).format(new Date())).toMatch(/[0-9]/)
    }
    expect(uiLang('sw')).toBe('en')
    expect(uiLang('zh-CN')).toBe('zh')
  })
})
