import type { CollectionAfterChangeHook, CollectionBeforeChangeHook, CollectionSlug, PayloadRequest } from 'payload'

type Doc = Record<string, any>
/** a list whose rows have localized texts: text field → its plain English twin */
export type EnList = { name: string; fields: Record<string, string> }

const has = (v: unknown) => (typeof v === 'string' ? v.trim().length > 0 : !!v && typeof v === 'object' && /"text":"[^"]/.test(JSON.stringify(v)))
const same = (a: unknown, b: unknown) => JSON.stringify(a || null) === JSON.stringify(b || null)
// field names may sit one group deep: "seo.metaTitle"
const split = (path: string) => (path.includes('.') ? path.split('.') : ['', path]) as [string, string]
const get = (o: Doc | null | undefined, path: string) => { const [g, k] = split(path); return (g ? o?.[g] : o)?.[k] }

/**
 * The admin forms have an Arabic part and an English part (Ahmed, 2027-01-02). The English inputs are plain fields
 * (titleEn, summaryEn, ...) and hold the truth: after each save in Arabic they are copied into the English version
 * of the localized fields, which is what the English site reads. An empty English input falls back to Arabic.
 * A save made in English (imports, brochure AI) fills the English inputs the other way round.
 * `required`: the localized field that may never be empty (title / name).
 */
export function englishSync(collection: CollectionSlug, plain: Record<string, string>, lists: EnList[] = [], required = 'title') {
  const beforeChange: CollectionBeforeChangeHook = ({ data, req, context }) => {
    if (!data || context?.enSync || req.locale !== 'en') return data
    for (const [loc, en] of Object.entries(plain)) {
      const [g, k] = split(loc)
      const at = g ? data[g] : data
      if (at && k in at) at[split(en)[1]] = at[k]
    }
    for (const l of lists) {
      if (!Array.isArray(data[l.name])) continue
      data[l.name] = data[l.name].map((r: Doc) => {
        const o = { ...r }
        for (const [t, en] of Object.entries(l.fields)) if (t in o) o[en] = o[t]
        return o
      })
    }
    return data
  }

  const afterChange: CollectionAfterChangeHook = async ({ doc, req, context }) => {
    if (context?.enSync || (req.locale && req.locale !== 'ar')) return doc
    const keep = { locale: req.locale, fallbackLocale: req.fallbackLocale }
    try {
      const current = (await req.payload.findByID({ collection, id: doc.id, locale: 'en', fallbackLocale: false as never, draft: true, depth: 0, overrideAccess: true, req, disableErrors: true })) as Doc | null
      if (!current) return doc
      const data: Doc = {}
      let changed = false
      let english = has(current[required])
      for (const [loc, en] of Object.entries(plain)) {
        const twin = get(doc, en)
        if (has(twin)) english = true
        const value = has(twin) ? twin : loc === required ? doc[loc] : null
        if (!same(value, get(current, loc))) changed = true
        const [g, k] = split(loc)
        if (g) data[g] = { ...(data[g] || current[g] || {}), [k]: value }
        else data[k] = value
      }
      // every list goes along: a required text left empty in English would stop the whole save
      for (const l of lists) {
        const arabic = new Map<string, Doc>(((doc[l.name] as Doc[]) || []).map((r) => [String(r.id), r]))
        data[l.name] = ((current[l.name] as Doc[]) || []).map((r) => {
          const o = { ...r }
          for (const [t, en] of Object.entries(l.fields)) {
            if (has(r[en])) english = true
            o[t] = has(r[en]) ? r[en] : arabic.get(String(r.id))?.[t] ?? null
            if (!same(o[t], r[t])) changed = true
          }
          return o
        })
      }
      if (!english || !changed) return doc
      if (doc.slug) data.slug = doc.slug
      const saved = (await req.payload.update({ collection, id: doc.id, locale: 'en', data, draft: doc._status === 'draft', depth: 0, overrideAccess: true, req, context: { enSync: true, skipPriceHistory: true } })) as Doc
      // the form must know the time of this second save, or the next one says "someone else changed this page"
      doc.updatedAt = saved.updatedAt
    } catch (e) {
      console.error('[englishSync]', collection, e)
    } finally {
      req.locale = keep.locale
      req.fallbackLocale = keep.fallbackLocale as PayloadRequest['fallbackLocale']
    }
    return doc
  }
  return { beforeChange, afterChange }
}
