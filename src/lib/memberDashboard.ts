import type { Payload } from 'payload'
import { boardRows, loadStats } from './market'

type Any = Record<string, any>
const ids = (v: unknown) => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? (x as Any).id : x)).filter((x) => Number.isInteger(x)) : []) as number[]
const img = (d: Any) => d?.heroImage?.sizes?.card?.url || d?.heroImage?.url || d?.image?.sizes?.card?.url || d?.image?.url || ''
const rel = (v: Any) => (v && typeof v === 'object' ? { id: v.id, name: v.name || '', slug: v.slug || '' } : null)

export type Update = { key: string; type: 'price' | 'project' | 'newUnit' | 'newProject' | 'profile'; title: string; href: string; date: string; before?: number | null; after?: number | null; pct?: number | null; status?: string | null }

/** Fields the member has not given yet (the "complete your details" notice shows only when this is not empty). */
export const missingFields = (m: Any) => [!String(m.name || '').trim() ? 'name' : '', !String(m.phone || '').trim() ? 'phone' : ''].filter(Boolean) as ('name' | 'phone')[]

/** What changed in the things this member liked or follows (newest first). Read on every visit, so always current. */
export async function memberUpdates(payload: Payload, m: Any, lang: 'ar' | 'en'): Promise<Update[]> {
  const favP = ids(m.favProjects), favU = ids(m.favProperties), fArea = ids(m.followAreas), fDev = ids(m.followDevs)
  const since = new Date(Date.now() - 45 * 864e5).toISOString()
  const out: Update[] = []
  const find = (collection: 'projects' | 'properties', where: Any, limit = 20) =>
    payload.find({ collection, where, limit, depth: 0, locale: lang, overrideAccess: false, sort: '-updatedAt' }).then((r) => r.docs as Any[]).catch(() => [] as Any[])
  // price changes on liked projects / units
  const or: Any[] = []
  if (favU.length) or.push({ and: [{ kind: { equals: 'property' } }, { refId: { in: favU } }] })
  if (favP.length) or.push({ and: [{ kind: { equals: 'project' } }, { refId: { in: favP } }] })
  if (or.length) {
    const hist = (await payload.find({ collection: 'price-history', where: { and: [{ date: { greater_than: since } }, { or }] }, sort: '-date', limit: 40, depth: 0, overrideAccess: true })).docs as Any[]
    const seen = new Set<string>()
    const byId = new Map<string, Any>()
    const projs = favP.length ? await find('projects', { id: { in: favP } }, 200) : []
    const units = favU.length ? await find('properties', { id: { in: favU } }, 200) : []
    projs.forEach((d) => byId.set(`project:${d.id}`, d)); units.forEach((d) => byId.set(`property:${d.id}`, d))
    for (const h of hist) {
      const k = `${h.kind}:${h.refId}`
      if (seen.has(k) || h.previous == null) continue
      const d = byId.get(k); if (!d) continue
      seen.add(k)
      out.push({ key: `price:${k}:${h.date}`, type: 'price', title: d.title, href: `/${h.kind === 'project' ? 'projects' : 'properties'}/${d.slug}`, date: h.date, before: h.previous, after: h.price })
    }
    // other edits to liked projects (status, completion, handover)
    for (const d of projs) {
      if (d.updatedAt > since && !seen.has(`project:${d.id}`)) out.push({ key: `proj:${d.id}:${d.updatedAt}`, type: 'project', title: d.title, href: `/projects/${d.slug}`, date: d.updatedAt, pct: d.completionPercent ?? null, status: d.status || null })
    }
  }
  // new units in liked projects, followed areas, followed developers
  const unitOr: Any[] = []
  if (favP.length) unitOr.push({ project: { in: favP } })
  if (fArea.length) unitOr.push({ area: { in: fArea } })
  if (fDev.length) unitOr.push({ developer: { in: fDev } })
  if (unitOr.length) {
    for (const d of await find('properties', { and: [{ createdAt: { greater_than: since } }, { availability: { equals: 'available' } }, { or: unitOr }] }, 10))
      if (!favU.includes(d.id)) out.push({ key: `unit:${d.id}`, type: 'newUnit', title: d.title, href: `/properties/${d.slug}`, date: d.createdAt, after: d.price ?? null })
  }
  // new projects in followed areas / by followed developers
  const projOr: Any[] = []
  if (fArea.length) projOr.push({ area: { in: fArea } })
  if (fDev.length) projOr.push({ developer: { in: fDev } })
  if (projOr.length) {
    for (const d of await find('projects', { and: [{ createdAt: { greater_than: since } }, { or: projOr }] }, 10))
      if (!favP.includes(d.id)) out.push({ key: `newproj:${d.id}`, type: 'newProject', title: d.title, href: `/projects/${d.slug}`, date: d.createdAt, after: d.startingPrice ?? null })
  }
  return out.sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30)
}

/** Everything the "حسابي" page shows: liked projects and units, followed areas and developers with live figures. */
export async function memberDashboard(payload: Payload, m: Any, lang: 'ar' | 'en') {
  const favP = ids(m.favProjects), favU = ids(m.favProperties), fArea = ids(m.followAreas), fDev = ids(m.followDevs)
  const q = (collection: 'projects' | 'properties' | 'areas' | 'developers', list: number[]) =>
    list.length ? payload.find({ collection, where: { id: { in: list } }, limit: 100, depth: 1, locale: lang, overrideAccess: false }).then((r) => r.docs as Any[]).catch(() => [] as Any[]) : Promise.resolve([] as Any[])
  const [projects, units, areas, devs, updates] = await Promise.all([q('projects', favP), q('properties', favU), q('areas', fArea), q('developers', fDev), memberUpdates(payload, m, lang)])
  // price history of liked projects (for the little charts)
  const hist = favP.length ? ((await payload.find({ collection: 'price-history', where: { and: [{ kind: { equals: 'project' } }, { refId: { in: favP } }] }, sort: 'date', limit: 1000, depth: 0, overrideAccess: true })).docs as Any[]) : []
  // official market figures for followed areas and for the areas of liked items
  const areaIds = [...new Set([...fArea, ...projects.map((p) => rel(p.area)?.id), ...units.map((u) => rel(u.area)?.id)].filter(Boolean) as number[])]
  const rows = areaIds.length ? boardRows(await loadStats({ area: { in: areaIds } }), 'sale') : []
  const market = (id?: number | null) => {
    const r = rows.find((x) => x.areaId === id)
    return r ? { avgSqft: r.avgSqft, mom: r.mom, yoy: r.yoy, count: r.count, months: r.months, values: r.valSeries } : null
  }
  const devCounts = fDev.length ? ((await payload.find({ collection: 'projects', where: { developer: { in: fDev } }, limit: 500, depth: 0, overrideAccess: false })).docs as Any[]) : []
  return {
    projects: projects.map((p) => ({
      id: p.id, title: p.title, slug: p.slug, img: img(p), price: p.startingPrice ?? null, status: p.status || null, pct: p.completionPercent ?? null, handover: p.handover || null,
      area: rel(p.area), developer: rel(p.developer), prices: hist.filter((h) => h.refId === p.id).map((h) => ({ date: h.date, price: h.price })),
    })),
    units: units.map((u) => ({ id: u.id, title: u.title, slug: u.slug, img: img(u), price: u.price ?? null, purpose: u.purpose, beds: u.bedrooms ?? null, size: u.size ?? null, area: rel(u.area), availability: u.availability })),
    areas: areas.map((a) => ({ id: a.id, name: a.name, slug: a.slug, img: img(a), market: market(a.id) })),
    devs: devs.map((d) => {
      const mine = devCounts.filter((p) => (typeof p.developer === 'object' ? p.developer?.id : p.developer) === d.id)
      return { id: d.id, name: d.name, slug: d.slug, logo: d.logo?.sizes?.thumb?.url || d.logo?.url || '', ready: mine.filter((p) => p.status === 'ready').length, offplan: mine.filter((p) => p.status === 'offplan').length, upcoming: mine.filter((p) => p.status === 'upcoming').length }
    }),
    updates,
    missing: missingFields(m),
  }
}
