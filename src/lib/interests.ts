import type { Payload } from 'payload'

/**
 * Interest score of a member (Ahmed's example: محمد قعد 5 دقايق في مشروع أ ورجع له وعمل ❤️ → مشروع أ أعلى نقط).
 *  - each view of a project / unit / area page: 1 point
 *  - each minute the page stayed open: 1 point (up to 10 per view)
 *  - coming back on another day: 3 points per extra day
 *  - ❤️ (favourite): 10 points
 * Units also count toward their project, area and developer, so "مشروع أ في دبي هيلز، شقة غرفتين" comes out.
 */
export type Interests = {
  projects: { id: number; score: number }[]
  areas: { id: number; score: number }[]
  developers: { id: number; score: number }[]
  types: { type: string; score: number }[]
  bedrooms: number | null
  purpose: 'sale' | 'rent' | null
  budget: { min: number; max: number } | null
  computedAt: string
}

const top = (m: Map<number | string, number>, n = 3) => [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, n)
const add = <K>(m: Map<K, number>, k: K | null | undefined, v: number) => { if (k != null && k !== '') m.set(k, (m.get(k) || 0) + v) }
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number | null | undefined))

export async function computeInterests(payload: Payload, member: { id: number; visitorIds?: { vid: string }[] | null; favProperties?: unknown[] | null; favProjects?: unknown[] | null }): Promise<Interests> {
  const vids = (member.visitorIds || []).map((v) => v.vid).filter(Boolean)
  const since = new Date(Date.now() - 90 * 864e5).toISOString()
  const views = vids.length
    ? (await payload.find({ collection: 'page-views', where: { and: [{ visitor: { in: vids } }, { createdAt: { greater_than: since } }, { kind: { in: ['project', 'property', 'area', 'developer'] } }] }, limit: 5000, depth: 0, pagination: false, overrideAccess: true, select: { kind: true, refId: true, day: true, seconds: true } as never })).docs as unknown as { kind: string; refId?: number; day?: string; seconds?: number }[]
    : []

  // raw points per page (project / unit / area / developer)
  const raw = new Map<string, { points: number; days: Set<string> }>()
  for (const v of views) {
    if (!v.refId) continue
    const k = `${v.kind}:${v.refId}`
    const r = raw.get(k) || { points: 0, days: new Set<string>() }
    r.points += 1 + Math.min(10, Math.floor((v.seconds || 0) / 60))
    if (v.day) r.days.add(v.day)
    raw.set(k, r)
  }
  for (const r of raw.values()) r.points += Math.max(0, r.days.size - 1) * 3
  for (const p of member.favProperties || []) { const k = `property:${idOf(p)}`; const r = raw.get(k) || { points: 0, days: new Set() }; r.points += 10; raw.set(k, r) }
  for (const p of member.favProjects || []) { const k = `project:${idOf(p)}`; const r = raw.get(k) || { points: 0, days: new Set() }; r.points += 10; raw.set(k, r) }

  const ids = (kind: string) => [...raw.keys()].filter((k) => k.startsWith(`${kind}:`)).map((k) => Number(k.split(':')[1]))
  const [units, projects] = await Promise.all([
    ids('property').length ? payload.find({ collection: 'properties', where: { id: { in: ids('property') } }, limit: 500, depth: 0, pagination: false, overrideAccess: true, draft: false, select: { project: true, area: true, developer: true, type: true, bedrooms: true, price: true, purpose: true } as never }) : { docs: [] },
    ids('project').length ? payload.find({ collection: 'projects', where: { id: { in: ids('project') } }, limit: 500, depth: 0, pagination: false, overrideAccess: true, select: { area: true, developer: true } as never }) : { docs: [] },
  ])
  const P = new Map<number, number>(), A = new Map<number, number>(), D = new Map<number, number>(), T = new Map<string, number>(), B = new Map<number, number>(), U = new Map<string, number>()
  const prices: { price: number; w: number }[] = []
  for (const [k, r] of raw) {
    const [kind, sid] = k.split(':')
    const id = Number(sid)
    if (kind === 'area') add(A, id, r.points)
    if (kind === 'developer') add(D, id, r.points)
    if (kind === 'project') {
      add(P, id, r.points)
      const p = (projects.docs as { id: number; area?: unknown; developer?: unknown }[]).find((d) => d.id === id)
      if (p) { add(A, idOf(p.area), r.points); add(D, idOf(p.developer), r.points / 2) }
    }
    if (kind === 'property') {
      const u = (units.docs as { id: number; project?: unknown; area?: unknown; developer?: unknown; type?: string; bedrooms?: number; price?: number; purpose?: string }[]).find((d) => d.id === id)
      if (!u) continue
      add(P, idOf(u.project), r.points)
      add(A, idOf(u.area), r.points)
      add(D, idOf(u.developer), r.points / 2)
      add(T, u.type, r.points)
      add(B, u.bedrooms, r.points)
      add(U, u.purpose, r.points)
      if (u.price) prices.push({ price: u.price, w: r.points })
    }
  }
  prices.sort((a, b) => a.price - b.price)
  const budget = prices.length ? { min: Math.round(prices[0].price * 0.9), max: Math.round(prices[prices.length - 1].price * 1.1) } : null
  return {
    projects: top(P).map(([id, score]) => ({ id: Number(id), score: Math.round(score) })),
    areas: top(A).map(([id, score]) => ({ id: Number(id), score: Math.round(score) })),
    developers: top(D).map(([id, score]) => ({ id: Number(id), score: Math.round(score) })),
    types: top(T as never).map(([type, score]) => ({ type: String(type), score: Math.round(score) })),
    bedrooms: (top(B as never, 1)[0]?.[0] as number | undefined) ?? null,
    purpose: ((top(U as never, 1)[0]?.[0] as 'sale' | 'rent' | undefined) ?? null),
    budget,
    computedAt: new Date().toISOString(),
  }
}

export const interestScore = (i?: Interests | null) => (i ? Math.max(0, ...i.projects.map((p) => p.score), ...i.areas.map((a) => a.score)) : 0)
