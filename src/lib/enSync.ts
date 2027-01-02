import type { CollectionAfterChangeHook, PayloadRequest } from 'payload'

type Doc = Record<string, any>
type Arr = { name: string; text: string; en: string }

const has = (v: unknown) => (typeof v === 'string' ? v.trim().length > 0 : !!v && typeof v === 'object' && /"text":"[^"]/.test(JSON.stringify(v)))

/**
 * The unit form has an Arabic part and an English part side by side (Ahmed, 2027-01-02). The English inputs are
 * plain fields (titleEn, summaryEn, ...); after each save in Arabic they are copied into the English version of
 * the localized fields, which is what the English site reads. An empty English input leaves the English version
 * as it was (the site then falls back to Arabic).
 */
export const englishSync =
  (collection: 'properties', plain: Record<string, string>, arrays: Arr[] = []): CollectionAfterChangeHook =>
  async ({ doc, req, context }) => {
    if (context?.enSync || (req.locale && req.locale !== 'ar')) return doc
    const data: Doc = {}
    for (const [loc, en] of Object.entries(plain)) if (has(doc[en])) data[loc] = doc[en]
    const draft = doc._status === 'draft'
    let current: Doc | null = null
    const need = arrays.filter((a) => Array.isArray(doc[a.name]) && doc[a.name].some((r: Doc) => has(r?.[a.en])))
    if (!Object.keys(data).length && !need.length) return doc
    // every list goes along: a required text left empty in English would stop the whole save
    const lists = arrays.filter((a) => Array.isArray(doc[a.name]))
    const keep = { locale: req.locale, fallbackLocale: req.fallbackLocale }
    try {
      if (lists.length || !('title' in data)) {
        current = await req.payload.findByID({ collection, id: doc.id, locale: 'en', fallbackLocale: false as never, draft: true, depth: 0, overrideAccess: true, req, disableErrors: true }) as Doc | null
      }
      // required in every language: keep what English has, else the Arabic text
      if (!('title' in data)) data.title = current?.title || doc.title
      for (const a of lists) {
        const old = new Map<string, string>(((current?.[a.name] as Doc[]) || []).map((r) => [String(r.id), r[a.text]]))
        data[a.name] = (doc[a.name] as Doc[]).map((r) => ({ ...r, [a.text]: has(r[a.en]) ? r[a.en] : old.get(String(r.id)) || r[a.text] }))
      }
      data.slug = doc.slug
      await req.payload.update({ collection, id: doc.id, locale: 'en', data, draft, depth: 0, overrideAccess: true, req, context: { enSync: true, skipPriceHistory: true } })
    } catch (e) {
      console.error('[englishSync]', e)
    } finally {
      req.locale = keep.locale
      req.fallbackLocale = keep.fallbackLocale as PayloadRequest['fallbackLocale']
    }
    return doc
  }
