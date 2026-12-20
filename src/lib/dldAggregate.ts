/**
 * Sums Dubai Land Department rows (sales transactions or Ejari rents) into one row per area × month:
 * count, median price, median AED/sqft, total. Used in the browser (CSV upload in «أرقام السوق»)
 * and on the server (monthly Dubai Pulse API sync). Column names are matched loosely, so the
 * DLD website CSV, the Dubai Pulse files and the API all work.
 */
export type MarketRowIn = { areaName: string; month: string; kind: 'sale' | 'rent' | 'valuation'; count: number; avgPrice: number | null; avgSqft: number | null; total: number; source: string }

export const normHead = (h: string) => h.toLowerCase().replace(/[^a-z0-9]/g, '')
const pick = (heads: string[], names: string[]) => { for (const n of names) { const i = heads.indexOf(n); if (i >= 0) return i } return -1 }
const median = (a: number[]) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); const m = s.length >> 1; return Math.round(s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) }
const num = (v: unknown) => { const n = Number(String(v ?? '').replace(/[, ]/g, '')); return isFinite(n) ? n : NaN }

/** YYYY-MM from ISO, DD-MM-YYYY, DD/MM/YYYY or MM/DD/YYYY. */
export function monthOf(v: unknown, dayFirst = true): string | null {
  const s = String(v ?? '').trim()
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/)
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}`
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/)
  if (m) return `${m[3]}-${(dayFirst ? m[2] : m[1]).padStart(2, '0')}`
  return null
}

export class DldAggregator {
  kind: 'sale' | 'rent' | 'valuation' = 'sale'
  read = 0
  used = 0
  dayFirst = true
  private col = { date: -1, amount: -1, size: -1, area: -1, group: -1, type: -1, sub: -1, multi: -1 }
  private aggs = new Map<string, { area: string; month: string; n: number; total: number; prices: number[]; sqft: number[] }>()
  constructor(private source = 'DLD') {}

  /** Reads the header row. Returns false when the file has no date / amount / area column. */
  setHeads(raw: string[]): boolean {
    const heads = raw.map(normHead)
    const rentAmount = pick(heads, ['annualamount', 'annualrent', 'annualamountaed'])
    const valAmount = pick(heads, ['propertytotalvalue'])
    this.kind = rentAmount >= 0 ? 'rent' : valAmount >= 0 ? 'valuation' : 'sale'
    this.col = {
      date: pick(heads, ['instancedate', 'transactiondate', 'registrationdate', 'contractstartdate', 'startdate', 'date']),
      amount: rentAmount >= 0 ? rentAmount : valAmount >= 0 ? valAmount : pick(heads, ['transvalue', 'actualworth', 'transactionvalue', 'amount', 'amountaed', 'price', 'value']),
      size: pick(heads, ['actualarea', 'procedurearea', 'propertysizesqm', 'transactionsizesqm', 'sizesqm', 'propertysize', 'size']),
      area: pick(heads, ['areaen', 'areanameen', 'area', 'areaname', 'community', 'areaar', 'areanamear']),
      // valuations: the size of the valued property (the CSV also has a procedure size)
      group: pick(heads, ['groupen', 'transgroupen', 'transactiongroup', 'transactiontype', 'group', 'groupar', 'transgroupar']),
      type: pick(heads, ['proptypeen', 'propertytypeen', 'propertytype', 'ejaripropertytypeen', 'proptypear', 'propertytypear']),
      sub: pick(heads, ['propsbtypeen', 'propertysubtypeen', 'propertysubtype', 'ejaripropertysubtypeen', 'propsbtypear', 'propertysubtypear']),
      multi: pick(heads, ['totalproperties', 'noofprop', 'numberofproperties']),
    }
    return this.col.date >= 0 && this.col.amount >= 0 && this.col.area >= 0
  }

  /** Looks at sample rows: a first date part above 12 means day-first, a second part above 12 means month-first. */
  guessDateOrder(sample: string[][]) {
    let d = 0, m = 0
    for (const c of sample) { const x = String(c[this.col.date] || '').match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d{4}/); if (x) { if (+x[1] > 12) d++; if (+x[2] > 12) m++ } }
    this.dayFirst = !(m > d)
  }

  add(c: unknown[]) {
    this.read++
    const col = this.col
    // sales only (not mortgages or gifts); homes only (units and villas, not land or buildings); one property per rent contract
    if (col.group >= 0 && this.kind === 'sale' && !/sale|بيع/i.test(String(c[col.group] || ''))) return
    // the sub-type says best what it is (a villa is type "Building", sub-type "Villa"); land never counts
    const type = col.type >= 0 ? String(c[col.type] || '') : ''
    const subType = col.sub >= 0 ? String(c[col.sub] || '') : ''
    if (/land|ارض|أرض/i.test(type)) return
    if (subType) { if (!/villa|flat|apartment|residential|فيلا|فيلل|فلل|شق[هة]|سكني/i.test(subType) || /hotel|فندق/i.test(subType)) return }
    else if (type && !/unit|villa|apartment|flat|وحدة|فيلا|شقة/i.test(type)) return
    if (col.multi >= 0 && num(c[col.multi]) > 1) return
    const month = monthOf(c[col.date], this.dayFirst)
    const amount = num(c[col.amount])
    const area = String(c[col.area] || '').trim()
    if (!month || !area || !(amount > 0)) return
    const sqm = col.size >= 0 ? num(c[col.size]) : NaN
    const key = `${area.toLowerCase()}|${month}`
    let a = this.aggs.get(key)
    if (!a) { a = { area, month, n: 0, total: 0, prices: [], sqft: [] }; this.aggs.set(key, a) }
    a.n++; a.total += amount; a.prices.push(amount)
    if (sqm > 5) a.sqft.push(amount / (sqm * 10.7639))
    this.used++
  }

  rows(): MarketRowIn[] {
    return [...this.aggs.values()].map((a) => ({ areaName: a.area, month: a.month, kind: this.kind, count: a.n, avgPrice: median(a.prices), avgSqft: median(a.sqft), total: Math.round(a.total), source: this.source }))
  }
}
