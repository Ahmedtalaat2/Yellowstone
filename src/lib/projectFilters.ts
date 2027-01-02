import type { Where } from 'payload'
import { featureOptions, propertyTypeOptions, statusOptions } from '../collections/Projects'

/** Project filters shared by the projects page and the site search. */
export const PKEYS = ['q', 'status', 'type', 'area', 'developer', 'feature', 'beds', 'min', 'max'] as const
export type PKey = (typeof PKEYS)[number]
export type PF = Partial<Record<PKey, string>>

const has = (o: { value: string }[], v?: string) => Boolean(v && o.some((x) => x.value === v))

export const cleanProjects = (sp: Record<string, string | undefined>): PF => {
  const f: PF = {}
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : ''
  if (q) f.q = q
  if (has(statusOptions as never, sp.status)) f.status = sp.status
  if (has(propertyTypeOptions as never, sp.type)) f.type = sp.type
  if (has(featureOptions as never, sp.feature)) f.feature = sp.feature
  for (const k of ['area', 'developer'] as const) if (typeof sp[k] === 'string' && sp[k]) f[k] = sp[k]!.slice(0, 120)
  for (const k of ['beds', 'min', 'max'] as const) if (sp[k] && /^\d+$/.test(sp[k]!)) f[k] = sp[k]
  return f
}

export const whereProjects = (f: PF): Where | undefined => {
  const and: Where[] = []
  if (f.q) and.push({ or: ['title', 'summary', 'area.name', 'area.slug', 'developer.name'].map((k) => ({ [k]: { like: f.q } })) })
  if (f.status) and.push({ status: { equals: f.status } })
  if (f.type) and.push({ propertyTypes: { in: [f.type] } })
  if (f.feature) and.push({ features: { in: [f.feature] } })
  if (f.area) and.push({ 'area.slug': { equals: f.area } })
  if (f.developer) and.push({ 'developer.slug': { equals: f.developer } })
  if (f.max) and.push({ startingPrice: { less_than_equal: Number(f.max) } })
  if (f.min) and.push({ startingPrice: { greater_than_equal: Number(f.min) } })
  if (f.beds) {
    const b = Number(f.beds)
    and.push(b >= 5 ? { bedroomsMax: { greater_than_equal: 5 } } : { and: [{ bedroomsMin: { less_than_equal: b } }, { bedroomsMax: { greater_than_equal: b } }] })
  }
  return and.length ? { and } : undefined
}

/** ?a=b&c=d from the filled values only. */
export const query = (f: Record<string, string | undefined>, extra: Record<string, string> = {}) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries({ ...f, ...extra })) if (v) p.set(k, v)
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const without = <T extends object>(f: T, k: keyof T): T => { const g = { ...f }; delete g[k]; return g }
