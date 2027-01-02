import type { Where } from 'payload'
import { propertyTypeOptions } from '../collections/Projects'

/** Unit filters shared by the units page, saved searches and the e-mail digest. */
export const KEYS = ['q', 'purpose', 'completion', 'category', 'type', 'area', 'developer', 'beds', 'min', 'max'] as const
export type Key = (typeof KEYS)[number]
export type F = Partial<Record<Key, string>>

export const clean = (sp: Record<string, string | undefined>): F => {
  const f: F = {}
  const q = typeof sp.q === 'string' ? sp.q.trim().slice(0, 80) : ''
  if (q) f.q = q
  if (sp.completion === 'ready' || sp.completion === 'offplan') f.completion = sp.completion
  if (sp.purpose === 'sale' || sp.purpose === 'rent') f.purpose = sp.purpose
  if (sp.category === 'residential' || sp.category === 'commercial') f.category = sp.category
  if (sp.type && propertyTypeOptions.some((o) => o.value === sp.type)) f.type = sp.type
  for (const k of ['area', 'developer', 'beds', 'min', 'max'] as const) if (sp[k] && /^\d+$/.test(sp[k]!)) f[k] = sp[k]
  return f
}

export const whereOf = (f: F): Where => {
  const and: Where[] = [{ availability: { in: ['available', 'reserved'] } }]
  if (f.q) and.push({ or: ['title', 'area.name', 'area.slug', 'project.title', 'developer.name'].map((k) => ({ [k]: { like: f.q } })) })
  if (f.completion) and.push({ completion: { equals: f.completion } })
  if (f.purpose) and.push({ purpose: { equals: f.purpose } })
  if (f.category) and.push(f.category === 'residential' ? { or: [{ category: { equals: 'residential' } }, { category: { exists: false } }] } : { category: { equals: f.category } })
  if (f.type) and.push({ type: { equals: f.type } })
  if (f.area) and.push({ area: { equals: Number(f.area) } })
  if (f.developer) and.push({ developer: { equals: Number(f.developer) } })
  if (f.beds) and.push(Number(f.beds) >= 4 ? { bedrooms: { greater_than_equal: Number(f.beds) } } : { bedrooms: { equals: Number(f.beds) } })
  if (f.min) and.push({ price: { greater_than_equal: Number(f.min) } })
  if (f.max) and.push({ price: { less_than_equal: Number(f.max) } })
  return { and }
}

