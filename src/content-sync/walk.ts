/**
 * Converts Payload docs to portable JSON for the content/ folder and back.
 * - Uploads are stored by file name, relationships by slug, localized fields as { ar, en }.
 * - IDs, timestamps and counters are left out so the files stay small and readable.
 */
import type { Field, Payload } from 'payload'

export const CONTENT_COLLECTIONS = ['developers', 'areas', 'projects', 'properties', 'posts'] as const
export type ContentCollection = (typeof CONTENT_COLLECTIONS)[number]
const SKIP = new Set(['id', 'createdAt', 'updatedAt', 'likes', 'views', 'viewCount', 'leadsCount', 'author', 'assignedTo'])

type Any = Record<string, any>
type Refs = { media: Map<number | string, string>; slugs: Map<string, Map<number | string, string>> }
type Ids = { media: Map<string, number | string>; ids: Map<string, Map<string, number | string>> }

const relId = (v: any) => (v && typeof v === 'object' ? v.id : v)

/** Fields that hold data (tabs/rows/collapsibles flattened, UI fields dropped). */
function dataFields(fields: Field[]): Field[] {
  const out: Field[] = []
  for (const f of fields as any[]) {
    if (f.type === 'ui') continue
    if (f.type === 'tabs') {
      for (const tab of f.tabs) {
        if (tab.name) out.push({ ...tab, type: 'group' } as Field)
        else out.push(...dataFields(tab.fields))
      }
    } else if ((f.type === 'row' || f.type === 'collapsible') && !f.name) out.push(...dataFields(f.fields))
    else if (f.name) out.push(f)
  }
  return out
}

/** Payload doc (locale: 'all') → portable JSON */
export function toPortable(fields: Field[], doc: Any, refs: Refs): Any {
  const out: Any = {}
  for (const f of dataFields(fields) as any[]) {
    if (SKIP.has(f.name)) continue
    let v = doc?.[f.name]
    if (v === undefined || v === null) continue
    const conv = (x: any) => value(f, x, refs)
    if (f.localized && f.type !== 'group' && typeof v === 'object' && !Array.isArray(v)) {
      const o: Any = {}
      for (const k of ['ar', 'en']) if (v[k] !== undefined && v[k] !== null && v[k] !== '') o[k] = conv(v[k])
      if (Object.keys(o).length) out[f.name] = o
    } else {
      const c = conv(v)
      if (c !== undefined) out[f.name] = c
    }
  }
  return out
}

function value(f: any, v: any, refs: Refs): any {
  if (v === null || v === undefined) return v
  switch (f.type) {
    case 'upload': {
      const one = (x: any) => refs.media.get(relId(x)) ?? null
      return f.hasMany ? (v as any[]).map(one).filter(Boolean) : one(v)
    }
    case 'relationship': {
      if (Array.isArray(f.relationTo)) return undefined
      const m = refs.slugs.get(f.relationTo)
      if (!m) return undefined
      const one = (x: any) => m.get(relId(x)) ?? null
      return f.hasMany ? (v as any[]).map(one).filter(Boolean) : one(v)
    }
    case 'group':
      return toPortable(f.fields, v, refs)
    case 'array':
      return (v as any[]).map((row) => toPortable(f.fields, row, refs))
    case 'blocks':
      return (v as any[]).map((row) => {
        const b = f.blocks.find((x: any) => x.slug === row.blockType)
        return { blockType: row.blockType, ...(b ? toPortable(b.fields, row, refs) : {}) }
      })
    default:
      return v
  }
}

/** Portable JSON → Payload data for one locale. `existing` (the saved doc) keeps array row ids stable between locales. */
export function fromPortable(fields: Field[], data: Any, locale: 'ar' | 'en', ids: Ids, existing?: Any): Any {
  const out: Any = {}
  for (const f of dataFields(fields) as any[]) {
    if (!(f.name in (data || {}))) continue
    let v = data[f.name]
    if (f.localized && f.type !== 'group' && v && typeof v === 'object' && !Array.isArray(v)) {
      // English is optional in the dashboard: a required field falls back to the Arabic text
      if (!(locale in v)) {
        if (f.required && locale === 'en' && 'ar' in v) v = v.ar
        else continue
      } else v = v[locale]
    }
    out[f.name] = back(f, v, locale, ids, existing?.[f.name])
  }
  return out
}

function back(f: any, v: any, locale: 'ar' | 'en', ids: Ids, existing: any): any {
  if (v === null || v === undefined) return null
  switch (f.type) {
    case 'upload': {
      const one = (x: string) => ids.media.get(x) ?? null
      return f.hasMany ? (v as string[]).map(one).filter(Boolean) : one(v)
    }
    case 'relationship': {
      const m = ids.ids.get(f.relationTo)
      const one = (x: string) => m?.get(x) ?? null
      return f.hasMany ? (v as string[]).map(one).filter(Boolean) : one(v)
    }
    case 'group':
      return fromPortable(f.fields, v, locale, ids, existing)
    case 'array':
      return (v as any[]).map((row, i) => ({ ...(existing?.[i]?.id ? { id: existing[i].id } : {}), ...fromPortable(f.fields, row, locale, ids, existing?.[i]) }))
    case 'blocks':
      return (v as any[]).map((row, i) => {
        const b = f.blocks.find((x: any) => x.slug === row.blockType)
        return { blockType: row.blockType, ...(existing?.[i]?.id ? { id: existing[i].id } : {}), ...(b ? fromPortable(b.fields, row, locale, ids, existing?.[i]) : {}) }
      })
    default:
      return v
  }
}

export const fieldsOf = (payload: Payload, slug: string) => payload.collections[slug as 'projects'].config.fields
export const globalFields = (payload: Payload, slug: string) => payload.globals.config.find((g) => g.slug === slug)!.fields
