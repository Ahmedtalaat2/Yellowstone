import type { Payload } from 'payload'
import { KEEP_DEALS, KEEP_MONTHS, type Deal, type HistoryRowIn, type MonthStat } from './dealHistory'

const norm = (s: unknown) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()
const isArabic = (s: string) => /[\u0600-\u06ff]/.test(s)

type Old = { id: number; key: string; scope: string; kind: string; nameAr?: string | null; nameEn?: string | null; areaKey?: string | null; months?: Record<string, MonthStat> | null; deals?: Deal[] | null }

/**
 * The index of saved rows is kept for a few minutes between the upload batches of one file,
 * so a big file does not read the whole table again for every batch.
 */
let cache: { at: number; rows: Map<string, Old>; alias: Map<string, string>; sig: Map<string, string[]> } | null = null

const sigsOf = (o: { scope: string; kind: string; months?: Record<string, MonthStat> | null }) =>
  Object.entries(o.months || {}).filter(([, m]) => m.a[0] >= 2).map(([m, s]) => `${o.scope}|${o.kind}|${m}|${s.a[0]}|${s.a[5]}`)

async function index(payload: Payload) {
  if (cache && Date.now() - cache.at < 10 * 60 * 1000) return cache
  const docs = (await payload.find({ collection: 'deal-history' as never, limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { key: true, scope: true, kind: true, nameAr: true, nameEn: true, areaKey: true, months: true, deals: true } as never })).docs as unknown as Old[]
  const rows = new Map<string, Old>()
  const alias = new Map<string, string>()
  const sig = new Map<string, string[]>()
  for (const o of docs) {
    rows.set(`${o.key}|${o.kind}`, o)
    for (const n of [o.nameAr, o.nameEn]) if (n) alias.set(`${o.scope}|${o.scope === 'project' ? `${o.areaKey}|` : ''}${norm(n)}`, o.key)
    for (const s of sigsOf(o)) sig.set(s, [...(sig.get(s) || []), o.key])
  }
  cache = { at: Date.now(), rows, alias, sig }
  return cache
}

/**
 * Saves the summed-up rows: one row per area or project × sale/rent. A month that comes again replaces
 * the old one, and the newest deals are merged. The Arabic and English DLD files hold the same deals,
 * so a month with the same count and total pairs «الخليج التجاري» with «Business Bay» on ONE row.
 */
export async function saveHistoryRows(payload: Payload, rows: HistoryRowIn[]) {
  const ix = await index(payload)
  const [areas, projects] = await Promise.all([
    payload.find({ collection: 'areas', limit: 500, depth: 0, overrideAccess: true, locale: 'all' as never }),
    payload.find({ collection: 'projects', limit: 2000, depth: 0, overrideAccess: true, locale: 'all' as never, select: { title: true } as never }),
  ])
  const areaBy = new Map<string, number>()
  for (const a of areas.docs as unknown as Record<string, unknown>[]) for (const n of [a.dldName, ...(a.name && typeof a.name === 'object' ? Object.values(a.name as object) : [a.name])]) if (n) areaBy.set(norm(n), a.id as number)
  const projBy = new Map<string, number>()
  for (const p of projects.docs as unknown as Record<string, unknown>[]) for (const n of p.title && typeof p.title === 'object' ? Object.values(p.title as object) : [p.title]) if (n) projBy.set(norm(n), p.id as number)

  const oldest = (() => { const d = new Date(); d.setUTCMonth(d.getUTCMonth() - KEEP_MONTHS); return d.toISOString().slice(0, 7) })()
  let saved = 0, skipped = 0
  // areas first, so their projects find the area's key
  const list = [...rows].sort((a, b) => (a.scope === b.scope ? 0 : a.scope === 'area' ? -1 : 1))
  for (const r of list) {
    const kind = r.kind === 'rent' ? 'rent' : r.kind === 'sale' ? 'sale' : null
    const scope = r.scope === 'project' ? 'project' : r.scope === 'area' ? 'area' : null
    const areaName = String(r.area || '').trim().slice(0, 160)
    const name = (scope === 'project' ? String(r.project || '') : areaName).trim().slice(0, 160)
    if (!kind || !scope || !name || !r.months || typeof r.months !== 'object') { skipped++; continue }
    const months: Record<string, MonthStat> = {}
    for (const [m, v] of Object.entries(r.months)) if (/^\d{4}-\d{2}$/.test(m) && m >= oldest && Array.isArray(v?.a)) months[m] = v
    if (!Object.keys(months).length) { skipped++; continue }
    const lang: 'ar' | 'en' = isArabic(name) ? 'ar' : 'en'
    const areaKey = ix.alias.get(`area|${norm(areaName)}`) || norm(areaName)
    const aliasKey = `${scope}|${scope === 'project' ? `${areaKey}|` : ''}${norm(name)}`
    let key = ix.alias.get(aliasKey)
    if (!key) {
      // the same deals in the other language's file
      const cands = new Map<string, number>()
      for (const s of sigsOf({ scope, kind, months })) for (const k of ix.sig.get(s) || []) cands.set(k, (cands.get(k) || 0) + 1)
      const free = [...cands.keys()].filter((k) => { const o = ix.rows.get(`${k}|${kind}`); return o && (lang === 'ar' ? !o.nameAr : !o.nameEn) })
      if (free.length === 1) key = free[0]
    }
    if (!key) key = scope === 'project' ? `${areaKey}|${norm(name)}` : areaKey
    ix.alias.set(aliasKey, key)
    const prev = ix.rows.get(`${key}|${kind}`)
    const allMonths = { ...(prev?.months || {}), ...months }
    for (const m of Object.keys(allMonths)) if (m < oldest) delete allMonths[m]
    const seen = new Set<string>()
    const deals = [...(Array.isArray(r.deals) ? r.deals : []), ...(prev?.deals || [])]
      .filter((d) => Array.isArray(d) && /^\d{4}-\d{2}-\d{2}$/.test(String(d[0])) && Number(d[3]) > 0)
      .filter((d) => { const s = `${d[0]}|${d[2]}|${d[3]}`; if (seen.has(s)) return false; seen.add(s); return true })
      .sort((a, b) => (a[0] < b[0] ? 1 : -1))
      .slice(0, KEEP_DEALS)
      .map((d) => [String(d[0]), String(d[1] || '').slice(0, 3), d[2] == null ? null : Math.round(Number(d[2])), Math.round(Number(d[3])), d[4] ? 1 : 0] as Deal)
    const ms = Object.keys(allMonths).sort()
    const last12 = ms.slice(-12).reduce((t, m) => t + (allMonths[m].a[0] || 0), 0)
    const nameAr = lang === 'ar' ? name : prev?.nameAr || null
    const nameEn = lang === 'en' ? name : prev?.nameEn || null
    const otherArea = scope === 'project' ? ix.rows.get(`${areaKey}|${kind}`) || ix.rows.get(`${areaKey}|sale`) : null
    const data = {
      key, scope, kind, nameAr, nameEn, areaKey: scope === 'project' ? areaKey : key,
      areaNameAr: scope === 'area' ? nameAr : otherArea?.nameAr || (lang === 'ar' ? areaName : null),
      areaNameEn: scope === 'area' ? nameEn : otherArea?.nameEn || (lang === 'en' ? areaName : null),
      area: areaBy.get(norm(areaName)) ?? (nameAr && scope === 'area' ? areaBy.get(norm(nameAr)) : undefined) ?? (nameEn && scope === 'area' ? areaBy.get(norm(nameEn)) : undefined) ?? null,
      project: scope === 'project' ? projBy.get(norm(nameAr || '')) ?? projBy.get(norm(nameEn || '')) ?? null : null,
      months: allMonths, deals: scope === 'project' ? deals : [], deals12: last12, lastMonth: ms[ms.length - 1] || null,
    }
    if (prev) await payload.update({ collection: 'deal-history' as never, id: prev.id, data: data as never, overrideAccess: true })
    else {
      const d = await payload.create({ collection: 'deal-history' as never, data: data as never, overrideAccess: true })
      ;(data as Record<string, unknown>).id = (d as { id: number }).id
    }
    const row = { ...(data as unknown as Old), id: prev?.id ?? (data as unknown as Old).id }
    ix.rows.set(`${key}|${kind}`, row)
    for (const n of [nameAr, nameEn]) if (n) ix.alias.set(`${scope}|${scope === 'project' ? `${areaKey}|` : ''}${norm(n)}`, key)
    for (const s of sigsOf(row)) { const l = ix.sig.get(s) || []; if (!l.includes(key)) ix.sig.set(s, [...l, key]) }
    saved++
  }
  ix.at = Date.now()
  return { saved, skipped }
}

export const dropHistoryCache = () => { cache = null }
