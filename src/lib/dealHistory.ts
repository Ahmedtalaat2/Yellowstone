/**
 * Sales and rent history per project and per area, from the same Dubai Land Department CSV files that
 * fill «أرقام السوق». Read IN THE BROWSER next to DldAggregator; only small summed-up rows go to the server:
 *  - per month: deals, median price, median AED/sqft and the quarter range of AED/sqft,
 *    also split by kind of home (f = flat, v = villa) and bedrooms (0 = studio … 5 = 5 or more);
 *  - per project: its newest deals (date, bedrooms, size, price, off-plan) so the page can list them.
 * Used by the project and area pages and by «بيتك يسوى كام» (src/app/(frontend)/[lang]/valuation).
 */
import { monthOf, normHead } from './dldAggregate'

/** [deals, median price, median AED/sqft, 25th pct AED/sqft, 75th pct AED/sqft, total] */
export type Stat = [number, number | null, number | null, number | null, number | null, number]
export type MonthStat = { a: Stat; r?: Record<string, Stat> }
/** [date YYYY-MM-DD, home key (f2, v4… or ''), size sqft, price, 1 = off-plan] */
export type Deal = [string, string, number | null, number, 0 | 1]
export type HistoryRowIn = { scope: 'project' | 'area'; kind: 'sale' | 'rent'; area: string; project: string; months: Record<string, MonthStat>; deals: Deal[] }

export const KEEP_DEALS = 25
export const KEEP_MONTHS = 36

const pick = (heads: string[], names: string[]) => { for (const n of names) { const i = heads.indexOf(n); if (i >= 0) return i } return -1 }
const num = (v: unknown) => { const n = Number(String(v ?? '').replace(/[, ]/g, '')); return isFinite(n) ? n : NaN }
const q = (s: number[], p: number) => { if (!s.length) return null; const i = (s.length - 1) * p; const lo = Math.floor(i); const hi = Math.ceil(i); return Math.round(s[lo] + (s[hi] - s[lo]) * (i - lo)) }
const stat = (prices: number[], sqft: number[]): Stat => {
  const p = [...prices].sort((a, b) => a - b)
  const s = [...sqft].sort((a, b) => a - b)
  return [p.length, q(p, 0.5), q(s, 0.5), q(s, 0.25), q(s, 0.75), Math.round(prices.reduce((t, x) => t + x, 0))]
}

/** Bedrooms from the DLD text: «استوديو» / Studio = 0, «غرفة» = 1, «غرفتان» = 2, «ثلاث غرف» / 3 B/R = 3 … 5 = five or more. */
const WORDS: [RegExp, number][] = [[/غرفتين|غرفتان|two/, 2], [/ثلاث|three/, 3], [/اربع|أربع|four/, 4], [/خمس|ست|سبع|ثمان|تسع|عشر|five|six|seven/, 5]]
export function roomsOf(v: unknown): number | null {
  const s = String(v ?? '').trim().toLowerCase()
  if (!s) return null
  if (/studio|استوديو|ستوديو/.test(s)) return 0
  const d = s.match(/\d+/)
  if (d) return Math.min(5, Number(d[0]))
  for (const [re, n] of WORDS) if (re.test(s)) return n
  if (/^غرف[ةه]( واحد[ةه])?$|^one/.test(s)) return 1
  return null
}

/** f = flat / apartment, v = villa / townhouse, null = not a home. */
export function homeOf(type: string, sub: string): 'f' | 'v' | null {
  const t = `${sub} ${type}`
  if (/land|ارض|أرض|hotel|فندق|office|مكتب|shop|محل|warehouse|مستودع/i.test(t)) return null
  if (/villa|فيلا|فيلل|فلل|town|تاون/i.test(t)) return 'v'
  if (/flat|apartment|شق[هة]|unit|وحدة|residential|سكني/i.test(t)) return 'f'
  return null
}

type Bucket = { prices: number[]; sqft: number[] }
type Acc = { area: string; project: string; months: Map<string, { a: Bucket; r: Map<string, Bucket> }>; deals: Deal[] }

export class DealAggregator {
  kind: 'sale' | 'rent' | null = null
  used = 0
  dayFirst = true
  private col = { date: -1, amount: -1, size: -1, area: -1, project: -1, group: -1, type: -1, sub: -1, rooms: -1, offplan: -1, multi: -1 }
  private acc = new Map<string, Acc>()

  /** Reads the header row. Returns false when the file is not a sales or Ejari rent file. */
  setHeads(raw: string[]): boolean {
    const heads = raw.map(normHead)
    const rentAmount = pick(heads, ['annualamount', 'annualrent', 'annualamountaed'])
    if (pick(heads, ['propertytotalvalue']) >= 0) return false // valuations: no history kept
    this.kind = rentAmount >= 0 ? 'rent' : 'sale'
    this.col = {
      date: pick(heads, ['instancedate', 'transactiondate', 'registrationdate', 'contractstartdate', 'startdate', 'date']),
      amount: rentAmount >= 0 ? rentAmount : pick(heads, ['transvalue', 'actualworth', 'transactionvalue', 'amount', 'amountaed', 'price', 'value']),
      size: pick(heads, ['actualarea', 'procedurearea', 'propertysizesqm', 'transactionsizesqm', 'sizesqm', 'propertysize', 'size']),
      area: pick(heads, ['areaen', 'areanameen', 'area', 'areaname', 'community', 'areaar', 'areanamear']),
      project: pick(heads, ['projecten', 'projectnameen', 'project', 'projectname', 'projectar', 'projectnamear', 'buildingnameen', 'buildingname', 'buildingnamear']),
      group: pick(heads, ['groupen', 'transgroupen', 'transactiongroup', 'transactiontype', 'group', 'groupar', 'transgroupar']),
      type: pick(heads, ['proptypeen', 'propertytypeen', 'propertytype', 'ejaripropertytypeen', 'proptypear', 'propertytypear']),
      sub: pick(heads, ['propsbtypeen', 'propertysubtypeen', 'propertysubtype', 'ejaripropertysubtypeen', 'propsbtypear', 'propertysubtypear']),
      rooms: pick(heads, ['roomsen', 'rooms', 'roomsar', 'noofrooms', 'bedrooms']),
      offplan: pick(heads, ['isoffplanen', 'isoffplan', 'isoffplanar', 'offplan']),
      multi: pick(heads, ['totalproperties', 'noofprop', 'numberofproperties']),
    }
    return this.col.date >= 0 && this.col.amount >= 0 && this.col.area >= 0
  }

  private bucket(key: string, area: string, project: string) {
    let a = this.acc.get(key)
    if (!a) { a = { area, project, months: new Map(), deals: [] }; this.acc.set(key, a) }
    return a
  }

  add(c: unknown[]) {
    const col = this.col
    if (col.group >= 0 && this.kind === 'sale' && !/sale|بيع/i.test(String(c[col.group] || ''))) return
    if (col.multi >= 0 && num(c[col.multi]) > 1) return
    const type = col.type >= 0 ? String(c[col.type] || '') : ''
    const sub = col.sub >= 0 ? String(c[col.sub] || '') : ''
    const home = type || sub ? homeOf(type, sub) : 'f'
    if (!home) return
    const raw = String(c[col.date] || '').trim()
    const month = monthOf(raw, this.dayFirst)
    const amount = num(c[col.amount])
    const area = String(c[col.area] || '').trim()
    if (!month || !area || !(amount > 0)) return
    const day = (raw.match(/^\d{4}-\d{2}-(\d{2})/) || raw.match(this.dayFirst ? /^(\d{1,2})[-/.]/ : /^\d{1,2}[-/.](\d{1,2})[-/.]/) || [])[1]
    const date = `${month}-${String(day || '01').padStart(2, '0')}`
    const sqm = col.size >= 0 ? num(c[col.size]) : NaN
    const sqftSize = sqm > 5 ? Math.round(sqm * 10.7639) : null
    const perSqft = sqftSize ? amount / sqftSize : NaN
    const rooms = col.rooms >= 0 ? roomsOf(c[col.rooms]) : null
    const hk = rooms == null ? '' : `${home}${rooms}`
    const project = col.project >= 0 ? String(c[col.project] || '').trim() : ''
    const off: 0 | 1 = col.offplan >= 0 && /off|خارط/i.test(String(c[col.offplan] || '')) ? 1 : 0
    const keys: [string, string][] = [[`a|${area.toLowerCase()}`, '']]
    if (project) keys.push([`p|${area.toLowerCase()}|${project.toLowerCase()}`, project])
    for (const [key, proj] of keys) {
      const a = this.bucket(key, area, proj)
      let m = a.months.get(month)
      if (!m) { m = { a: { prices: [], sqft: [] }, r: new Map() }; a.months.set(month, m) }
      m.a.prices.push(amount)
      if (perSqft > 0) m.a.sqft.push(perSqft)
      if (hk) {
        let b = m.r.get(hk)
        if (!b) { b = { prices: [], sqft: [] }; m.r.set(hk, b) }
        b.prices.push(amount)
        if (perSqft > 0) b.sqft.push(perSqft)
      }
      if (proj) {
        a.deals.push([date, hk, sqftSize, Math.round(amount), off])
        if (a.deals.length > KEEP_DEALS * 4) { a.deals.sort((x, y) => (x[0] < y[0] ? 1 : -1)); a.deals.length = KEEP_DEALS }
      }
    }
    this.used++
  }

  rows(): HistoryRowIn[] {
    if (!this.kind) return []
    const kind = this.kind
    return [...this.acc.entries()].map(([key, a]) => {
      const months: Record<string, MonthStat> = {}
      for (const [m, b] of a.months) {
        const r: Record<string, Stat> = {}
        for (const [k, x] of b.r) r[k] = stat(x.prices, x.sqft)
        months[m] = { a: stat(b.a.prices, b.a.sqft), ...(Object.keys(r).length ? { r } : {}) }
      }
      const deals = a.deals.sort((x, y) => (x[0] < y[0] ? 1 : -1)).slice(0, KEEP_DEALS)
      return { scope: key.startsWith('p|') ? 'project' : 'area', kind, area: a.area, project: a.project, months, deals } as HistoryRowIn
    })
  }
}

/* ------------------------------------------------------------------ */
/* Reading the stored months (server and browser)                       */
/* ------------------------------------------------------------------ */

const lastMonths = (months: Record<string, MonthStat>, n: number) => Object.keys(months).sort().slice(-n)

/** Deals-weighted figures over the last `n` months, for all homes or one home key (f2, v4…). */
export function sumUp(months: Record<string, MonthStat> | null | undefined, n = 12, hk?: string) {
  const out = { deals: 0, price: null as number | null, sqft: null as number | null, lo: null as number | null, hi: null as number | null, from: '', to: '' }
  if (!months) return out
  const ms = lastMonths(months, n)
  let w = 0, wp = 0, ws = 0, wl = 0, wh = 0, np = 0, ns = 0, nr = 0
  for (const m of ms) {
    const s = hk ? months[m].r?.[hk] : months[m].a
    if (!s || !s[0]) continue
    const k = s[0]
    w += k
    if (s[1] != null) { wp += s[1] * k; np += k }
    if (s[2] != null) { ws += s[2] * k; ns += k }
    if (s[3] != null && s[4] != null) { wl += s[3] * k; wh += s[4] * k; nr += k }
  }
  out.deals = w
  out.price = np ? Math.round(wp / np) : null
  out.sqft = ns ? Math.round(ws / ns) : null
  out.lo = nr ? Math.round(wl / nr) : null
  out.hi = nr ? Math.round(wh / nr) : null
  out.from = ms[0] || ''
  out.to = ms[ms.length - 1] || ''
  return out
}

/** Median AED/sqft month by month (for the small line on the page). */
export const sqftLine = (months: Record<string, MonthStat> | null | undefined) =>
  months ? Object.keys(months).sort().filter((m) => months[m].a[2] != null).map((m) => ({ date: `${m}-01`, price: months[m].a[2] as number })) : []

export const homeKeys = (months: Record<string, MonthStat> | null | undefined, n = 12) => {
  const set = new Set<string>()
  if (months) for (const m of lastMonths(months, n)) for (const k of Object.keys(months[m].r || {})) set.add(k)
  return [...set].sort((a, b) => (a[0] === b[0] ? Number(a.slice(1)) - Number(b.slice(1)) : a < b ? -1 : 1))
}

export const homeLabel = (hk: string, lang: 'ar' | 'en') => {
  if (!hk) return '—'
  const r = Number(hk.slice(1))
  const villa = hk[0] === 'v'
  if (lang === 'en') return `${villa ? 'Villa' : 'Apartment'} · ${r === 0 ? 'Studio' : r >= 5 ? '5+ beds' : `${r} bed${r > 1 ? 's' : ''}`}`
  return `${villa ? 'فيلا' : 'شقة'} · ${r === 0 ? 'استوديو' : r >= 5 ? '5 غرف أو أكتر' : r === 1 ? 'غرفة' : r === 2 ? 'غرفتين' : `${r} غرف`}`
}
