import { cachedFind } from './payload'

/** One area on the market board: latest month vs. last month and vs. a year ago. */
export type MarketRow = {
  areaKey: string
  nameAr: string | null
  nameEn: string | null
  areaId: number | null
  month: string
  count: number
  avgPrice: number | null
  avgSqft: number | null
  mom: number | null // % change of AED/sqft (or price) vs. previous month
  yoy: number | null // % change vs. same month last year
  volume: number | null // total value of the month
  series: number[] // last 12 months AED/sqft (or price)
  yieldPct: number | null // gross rental yield: avg annual rent / avg sale price
}

type Stat = { areaKey: string; nameAr?: string | null; nameEn?: string | null; area?: number | { id: number } | null; month: string; kind: 'sale' | 'rent' | 'valuation'; count: number; avgPrice?: number | null; avgSqft?: number | null; total?: number | null }

const prevMonth = (m: string, back: number) => {
  const [y, mo] = m.split('-').map(Number)
  const d = new Date(Date.UTC(y, mo - 1 - back, 1))
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
}
const pct = (a?: number | null, b?: number | null) => (a && b ? Math.round(((a - b) / b) * 1000) / 10 : null)
const val = (s?: Stat) => (s ? s.avgSqft || s.avgPrice || null : null)

/** All market figures (aggregated monthly rows are small: ~100 areas × 24 months × 2). */
export async function loadStats(where?: Record<string, unknown>) {
  const res = await cachedFind({ collection: 'market-stats', limit: 20000, depth: 0, sort: 'month', where: where as never, pagination: false })
  return res.docs as unknown as Stat[]
}

export function boardRows(stats: Stat[], kind: 'sale' | 'rent' | 'valuation'): MarketRow[] {
  const byArea = new Map<string, Map<string, Stat>>()
  const other = new Map<string, Map<string, Stat>>()
  for (const s of stats) {
    const target = s.kind === kind ? byArea : kind !== 'valuation' && s.kind !== 'valuation' ? other : null
    if (!target) continue
    if (!target.has(s.areaKey)) target.set(s.areaKey, new Map())
    target.get(s.areaKey)!.set(s.month, s)
  }
  const rows: MarketRow[] = []
  for (const [areaKey, months] of byArea) {
    const keys = [...months.keys()].sort()
    const last = keys[keys.length - 1]
    const cur = months.get(last)!
    const series = Array.from({ length: 12 }, (_, i) => val(months.get(prevMonth(last, 11 - i)))).filter((v): v is number => v != null)
    const o = other.get(areaKey)
    const oLast = o ? o.get(last) || o.get(prevMonth(last, 1)) : undefined
    const sale = kind === 'sale' ? cur : oLast
    const rent = kind === 'rent' ? cur : oLast
    rows.push({
      areaKey,
      nameAr: [...months.values()].reverse().find((s) => s.nameAr)?.nameAr ?? null,
      nameEn: [...months.values()].reverse().find((s) => s.nameEn)?.nameEn ?? null,
      areaId: typeof cur.area === 'object' && cur.area ? cur.area.id : (cur.area as number | null) ?? null,
      month: last,
      count: cur.count,
      avgPrice: cur.avgPrice ?? null,
      avgSqft: cur.avgSqft ?? null,
      mom: pct(val(cur), val(months.get(prevMonth(last, 1)))),
      yoy: pct(val(cur), val(months.get(prevMonth(last, 12)))),
      volume: cur.total ?? null,
      series,
      yieldPct: sale?.avgPrice && rent?.avgPrice ? Math.round((rent.avgPrice / sale.avgPrice) * 1000) / 10 : null,
    })
  }
  return rows
}

/** Whole-market line per month (sum of counts, average of AED/sqft weighted by count). */
export function marketIndex(stats: Stat[], kind: 'sale' | 'rent' | 'valuation') {
  const m = new Map<string, { n: number; w: number; v: number; total: number }>()
  for (const s of stats) {
    if (s.kind !== kind) continue
    const x = m.get(s.month) || { n: 0, w: 0, v: 0, total: 0 }
    x.n += s.count
    const v = val(s)
    if (v) { x.w += s.count; x.v += v * s.count }
    x.total += s.total || 0
    m.set(s.month, x)
  }
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([month, x]) => ({ month, count: x.n, avg: x.w ? Math.round(x.v / x.w) : null, total: x.total }))
}
