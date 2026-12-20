import type { Payload } from 'payload'
import { DldAggregator, type MarketRowIn } from './dldAggregate'

const norm = (s: unknown) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()

const isArabic = (s: string) => /[\u0600-\u06ff]/.test(s)

/**
 * Saves summed-up market rows (one per area × month × sale/rent); the same month again replaces it.
 * The DLD file comes in Arabic or English. Both hold the same deals, so an area's month has the same
 * count and total in both: that pairs «الخليج التجاري» with «Business Bay» and keeps ONE row with both
 * names (nameAr / nameEn), never two.
 */
export async function saveMarketRows(payload: Payload, rows: Record<string, unknown>[] | MarketRowIn[]) {
  const areas = await payload.find({ collection: 'areas', limit: 500, depth: 0, overrideAccess: true, locale: 'all' as never })
  const byKey = new Map<string, number>()
  for (const a of areas.docs as unknown as Record<string, unknown>[]) {
    const names = [a.dldName, ...(typeof a.name === 'object' && a.name ? Object.values(a.name as object) : [a.name])]
    for (const n of names) if (n) byKey.set(norm(n), a.id as number)
  }
  type Old = { id: number; areaKey: string; nameAr?: string | null; nameEn?: string | null; month: string; kind: string; count: number; total?: number | null }
  const old = (await payload.find({ collection: 'market-stats', limit: 0, pagination: false, depth: 0, overrideAccess: true })).docs as unknown as Old[]
  const byRow = new Map(old.map((o) => [`${o.areaKey}|${o.month}|${o.kind}`, o]))
  const bySig = new Map<string, Old[]>()
  const alias = new Map<string, string>() // any known name → the row key it is saved under
  for (const o of old) {
    alias.set(o.areaKey, o.areaKey)
    if (o.nameAr) alias.set(norm(o.nameAr), o.areaKey)
    if (o.nameEn) alias.set(norm(o.nameEn), o.areaKey)
    const sig = `${o.month}|${o.kind}|${o.count}|${Math.round(Number(o.total || 0))}`
    bySig.set(sig, [...(bySig.get(sig) || []), o])
  }
  const list = (rows as Record<string, unknown>[]).map((r) => {
    const name = String(r.areaName || r.areaKey || '').trim()
    const lang: 'ar' | 'en' = r.nameLang === 'en' || r.nameLang === 'ar' ? (r.nameLang as 'ar' | 'en') : isArabic(name) ? 'ar' : 'en'
    return { r, name, lang, key: norm(name) }
  })
  // pass 1: learn which name in the other language each area has, from months whose figures match exactly
  for (const x of list) {
    if (alias.has(x.key)) continue
    const sig = `${x.r.month}|${x.r.kind}|${Number(x.r.count)}|${Math.round(Number(x.r.total || 0))}`
    const free = (o: Old) => (x.lang === 'ar' ? !o.nameAr && !isArabic(o.areaKey) : !o.nameEn && isArabic(o.areaKey))
    const cands = (bySig.get(sig) || []).filter(free)
    if (cands.length === 1) alias.set(x.key, cands[0].areaKey)
  }
  let saved = 0, skipped = 0
  const unmatched = new Set<string>()
  for (const { r, name, lang, key } of list) {
    const month = String(r.month || '')
    const kind = r.kind === 'rent' || r.kind === 'sale' || r.kind === 'valuation' ? (r.kind as 'sale' | 'rent' | 'valuation') : null
    const count = Number(r.count)
    if (!key || !/^\d{4}-\d{2}$/.test(month) || !kind || !(count >= 0)) { skipped++; continue }
    const areaKey = alias.get(key) || key
    alias.set(key, areaKey)
    const prev = byRow.get(`${areaKey}|${month}|${kind}`)
    const nameAr = lang === 'ar' ? name : prev?.nameAr || old.find((o) => o.areaKey === areaKey && o.nameAr)?.nameAr || (isArabic(areaKey) ? areaKey : null)
    const nameEn = lang === 'en' ? name : prev?.nameEn || old.find((o) => o.areaKey === areaKey && o.nameEn)?.nameEn || null
    const area = byKey.get(key) ?? byKey.get(areaKey) ?? (nameAr ? byKey.get(norm(nameAr)) : undefined) ?? (nameEn ? byKey.get(norm(nameEn)) : undefined) ?? null
    if (!area) unmatched.add(name)
    const num = (v: unknown) => (v == null || v === '' || !isFinite(Number(v)) ? null : Math.round(Number(v)))
    const data = { emirate: String(r.emirate || 'dubai'), areaKey, nameAr, nameEn, area, month, kind, count, avgPrice: num(r.avgPrice), avgSqft: num(r.avgSqft), total: num(r.total), source: String(r.source || 'DLD').slice(0, 40) }
    if (prev) await payload.update({ collection: 'market-stats', id: prev.id, data: data as never, overrideAccess: true })
    else {
      const doc = await payload.create({ collection: 'market-stats', data: data as never, overrideAccess: true })
      byRow.set(`${areaKey}|${month}|${kind}`, { ...(data as unknown as Old), id: (doc as { id: number }).id })
    }
    saved++
  }
  return { saved, skipped, unmatchedAreas: [...unmatched].slice(0, 50) }
}

/* ------------------------------------------------------------------ */
/* Dubai Pulse (official Dubai Government open-data API, free key)       */
/* ------------------------------------------------------------------ */

const BASE = process.env.DUBAI_PULSE_API || 'https://api.dubaipulse.gov.ae'
const DATASETS = {
  sale: { path: process.env.DUBAI_PULSE_SALES_PATH || '/open/dld/dld_transactions-open-api', dates: ['instance_date'] },
  rent: { path: process.env.DUBAI_PULSE_RENTS_PATH || '/open/dld/dld_rent_contracts-open-api', dates: ['registration_date', 'contract_start_date'] },
} as const
const PAGE = 1000

const ym = (d: Date) => `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
const firstOf = (y: number, m: number) => new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10)

/** Rows can come back as a bare list or inside results / data / rows / records. */
const listOf = (j: unknown): Record<string, unknown>[] => {
  if (Array.isArray(j)) return j as Record<string, unknown>[]
  const o = (j || {}) as Record<string, unknown>
  for (const k of ['results', 'result', 'data', 'rows', 'records', 'items']) {
    const v = o[k]
    if (Array.isArray(v)) return v as Record<string, unknown>[]
    if (v && typeof v === 'object') { const inner = listOf(v); if (inner.length) return inner }
  }
  return []
}

async function token(key: string, secret: string) {
  const r = await fetch(`${BASE}/oauth/client_credential/accesstoken?grant_type=client_credentials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: key, client_secret: secret }),
    signal: AbortSignal.timeout(30000),
  })
  const j = (await r.json().catch(() => ({}))) as { access_token?: string }
  if (!r.ok || !j.access_token) throw new Error(`Dubai Pulse refused the key (HTTP ${r.status})`)
  return j.access_token
}

/** One month of one dataset, page by page, straight into the aggregator. */
async function pullMonth(tok: string, kind: 'sale' | 'rent', y: number, m: number, agg: DldAggregator) {
  const ds = DATASETS[kind]
  let lastErr = ''
  for (const dateCol of ds.dates) {
    const filter = `${dateCol} >= '${firstOf(y, m)}' AND ${dateCol} < '${firstOf(y, m + 1)}'`
    let headsSet = false
    try {
      for (let offset = 0; offset < 400000; offset += PAGE) {
        const u = `${BASE}${ds.path}?${new URLSearchParams({ filter, limit: String(PAGE), offset: String(offset), order_by: dateCol })}`
        const r = await fetch(u, { headers: { Authorization: `Bearer ${tok}`, Accept: 'application/json' }, signal: AbortSignal.timeout(120000) })
        if (!r.ok) throw new Error(`HTTP ${r.status} on ${dateCol}`)
        const rows = listOf(await r.json())
        if (!rows.length) break
        if (!headsSet) { if (!agg.setHeads(Object.keys(rows[0]))) throw new Error('unknown columns'); headsSet = true }
        const keys = Object.keys(rows[0])
        for (const row of rows) agg.add(keys.map((k) => row[k]))
        if (rows.length < PAGE) break
      }
      return
    } catch (e) {
      lastErr = (e as Error).message
    }
  }
  throw new Error(lastErr)
}

let running = false

/**
 * Pulls the last 3 months (DLD adds late deals for a few weeks) of sales and rents and saves them.
 * Runs at most once a week on its own; `force` runs it now (the «تحديث الآن» button).
 */
export async function syncFromDubaiPulse(payload: Payload, { force = false } = {}) {
  if (running) return { ok: false, message: 'already running' }
  const s = (await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })) as unknown as Record<string, string | null | undefined>
  const key = (s.dldApiKey || '').trim()
  const secret = (s.dldApiSecret || '').trim()
  if (!key || !secret) return { ok: false, message: 'no key' }
  const last = s.dldLastSync ? Date.parse(String(s.dldLastSync).slice(0, 25)) : 0
  if (!force && last && Date.now() - last < 7 * 864e5) return { ok: true, message: 'up to date' }
  running = true
  const note = async (text: string) => {
    await payload.updateGlobal({ slug: 'site-settings', data: { dldSyncStatus: text.slice(0, 300), ...(text.startsWith('OK') ? { dldLastSync: new Date().toISOString() } : {}) } as never, overrideAccess: true, context: { quiet: true } }).catch(() => {})
  }
  try {
    const tok = await token(key, secret)
    const now = new Date()
    let saved = 0
    const months: string[] = []
    for (let back = 2; back >= 0; back--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1))
      months.push(ym(d))
      for (const kind of ['sale', 'rent'] as const) {
        const agg = new DldAggregator('DLD (Dubai Pulse)')
        await pullMonth(tok, kind, d.getUTCFullYear(), d.getUTCMonth(), agg)
        saved += (await saveMarketRows(payload, agg.rows())).saved
      }
    }
    const msg = `OK ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · ${months[0]} → ${months[months.length - 1]} · ${saved}`
    await note(msg)
    payload.logger.info(`Market sync: ${msg}`)
    return { ok: true, message: msg }
  } catch (e) {
    const msg = `ERROR ${new Date().toISOString().slice(0, 16).replace('T', ' ')} · ${(e as Error).message}`
    await note(msg)
    payload.logger.error(`Market sync: ${msg}`)
    return { ok: false, message: msg }
  } finally {
    running = false
  }
}
