import { describe, expect, it } from 'vitest'
import { matchOptions } from '@/lib/fold'

const l = (...n: string[]) => n.map((x) => ({ l: x }))

describe('matchOptions', () => {
  it('puts names starting with the typed text first and ignores case', () => {
    expect(matchOptions(l('New Business Bay', 'BUSINESS BAY', 'Al Furjan'), 'business').map((o) => o.l)).toEqual(['BUSINESS BAY', 'New Business Bay'])
  })
  it('matches words in any order and loose Arabic letters', () => {
    expect(matchOptions(l('Al Hebiah Fifth', 'Al Hebiah First'), 'fifth heb').map((o) => o.l)).toEqual(['Al Hebiah Fifth'])
    expect(matchOptions(l('مدينة الأعمال', 'مرسى دبي'), 'مدينه الاع').map((o) => o.l)).toEqual(['مدينة الأعمال'])
  })
  it('returns everything for an empty box and nothing for no match', () => {
    expect(matchOptions(l('A', 'B'), ' ')).toHaveLength(2)
    expect(matchOptions(l('A', 'B'), 'zz')).toHaveLength(0)
  })
})
