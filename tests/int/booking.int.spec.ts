import { describe, expect, it } from 'vitest'
import { freeSlots, openSlots } from '@/lib/officeHours'
import { relevantCatalog } from '@/lib/chatFocus'

const dubai = (iso: string) => new Date(Date.parse(iso) + 4 * 3600e3)

describe('office hours', () => {
  const slots = openSlots(14, Date.parse('2026-12-29T18:00:00Z'))
  it('is Monday to Saturday, 9:00 to 16:30 starts, Dubai time', () => {
    expect(slots.some((s) => dubai(s).getUTCDay() === 0)).toBe(false)
    expect(slots.some((s) => dubai(s).getUTCDay() === 6)).toBe(true)
    const day = slots.filter((s) => s.startsWith('2026-12-30')).map((s) => dubai(s).toISOString().slice(11, 16))
    expect(day).toHaveLength(16)
    expect([day[0], day[15]]).toEqual(['09:00', '16:30'])
  })
  it('drops every slot that touches a busy period', () => {
    const free = freeSlots(slots, [{ start: '2026-12-30T05:15:00Z', end: '2026-12-30T06:00:00Z' }])
    expect(free).not.toContain('2026-12-30T05:00:00.000Z')
    expect(free).not.toContain('2026-12-30T05:30:00.000Z')
    expect(free).toContain('2026-12-30T06:00:00.000Z')
  })
})

describe('relevantCatalog', () => {
  const rows = Array.from({ length: 200 }, (_, i) => `M:r${i} | منطقه رقم${i} | sale AED 1,000/sqft | ${i} deals`)
  const cat = ['## PROJECTS', 'P1 | فيلا', '', '## OFFICIAL MARKET FIGURES (x)', 'M:meydan one | ميدان وان / Meydan One | sale AED 1,852/sqft | 1 deals', ...rows].join('\n')
  it('keeps projects and the area the client named, and cuts the rest', () => {
    const out = relevantCatalog(cat, 'عايز اعرف الأسعار في الميدان')
    expect(out).toContain('P1 | فيلا')
    expect(out).toContain('ميدان وان')
    expect(out.split('\n').length).toBeLessThan(60)
  })
})
