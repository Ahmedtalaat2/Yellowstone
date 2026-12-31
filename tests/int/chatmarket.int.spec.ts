import { describe, expect, it } from 'vitest'
import { relevantCatalog } from '@/lib/chatFocus'
import { cleanIds, tableLang } from '@/lib/chatMarket'

const areas = Array.from({ length: 60 }, (_, i) => `M:area ${i} | Zone${i} / منطقه${i} | ${1000 - i} deals`)
const catalog = ['## AREAS', '## OFFICIAL MARKET FIGURES', ...areas, 'M:jumeirah first | جميرا الأولى / Jumeirah First | 2 deals', '### Whole market and rankings', 'M:* | Dubai', 'RANK x: M:area 1'].join('\n')

describe('market analysis in the chat', () => {
  it('sends the area the client named, in either spelling, however quiet it is', () => {
    expect(relevantCatalog(catalog, 'شوف لي جميره')).toContain('M:jumeirah first')
    expect(relevantCatalog(catalog, 'tell me about jumeirah')).toContain('M:jumeirah first')
    expect(relevantCatalog(catalog, 'hello')).not.toContain('M:jumeirah first')
  })
  it('adds the whole market and rankings only when the talk is about the market', () => {
    expect(relevantCatalog(catalog, 'قارن بين منطقتين')).toContain('RANK x')
    expect(relevantCatalog(catalog, 'Какие цены в Марине')).toContain('RANK x')
    expect(relevantCatalog(catalog, 'اسمي أحمد 😊')).not.toContain('RANK x')
  })
  it('accepts only row ids it knows, once each, five at most', () => {
    expect(cleanIds(['P12', 'P:12', 'U3', 'M:dubai marina', 'R:3189', 'X9', '<b>', 5, 'M:*', 'D1'])).toEqual(['P12', 'U3', 'M:dubai marina', 'R:3189', 'M:*'])
    expect(cleanIds(null)).toEqual([])
  })
  it('writes the table in the language of the answer', () => {
    expect([tableLang('ar', 'en'), tableLang('ru', 'ar'), tableLang(undefined, 'ar')]).toEqual(['ar', 'en', 'ar'])
  })
})
