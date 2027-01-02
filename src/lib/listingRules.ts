import { APIError, type CollectionBeforeChangeHook, type CollectionAfterChangeHook } from 'payload'
import { coordsFromLink } from './geo'
import { isDashUser } from '../access'
import { devListingGuard } from './devRequests'
import { notifyN8n, siteUrl } from './notify'

type Doc = Record<string, any>
type Kind = 'project' | 'property'

const priceKey = (kind: Kind) => (kind === 'project' ? 'startingPrice' : 'price')
const titleOf = (v: unknown) => (typeof v === 'string' ? v : v && typeof v === 'object' ? (v as Doc).ar || (v as Doc).en || '' : '')
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as Doc).id : v)

/**
 * Shared rules for projects and units (Ahmed, 2026-12-19):
 * - nothing is published without a price, a Trakheesi permit number, a Google Maps link and a main photo;
 * - the same name can't be added twice (duplicate warning);
 * - the map pin is read from the Google Maps link;
 * - a unit takes its developer (and area) from its project when left empty.
 */
export const listingBeforeChange =
  (kind: Kind): CollectionBeforeChangeHook =>
  async ({ data, originalDoc, operation, req, context }) => {
    if (context?.enSync) return data
    if (data) await devListingGuard(kind, data, originalDoc, operation, req)
    const merged: Doc = { ...(originalDoc || {}), ...(data || {}) }
    // the rules are for people in the dashboard; imports and seed scripts (no user) pass through
    const human = isDashUser(req.user)
    const collection = kind === 'project' ? 'projects' : 'properties'

    // duplicate name
    const title = titleOf(data?.title)
    if (human && title && (operation === 'create' || title !== titleOf(originalDoc?.title))) {
      const where: Doc = { title: { equals: title } }
      if (originalDoc?.id) where.id = { not_equals: originalDoc.id }
      const taken = async () => (await req.payload.find({ collection, where, limit: 1, depth: 0, draft: true, overrideAccess: true, req, select: { title: true } as any })).docs.length > 0
      let dup = await taken()
      // copying the same listing again: "(نسخة)" becomes "(نسخة 2)", "(نسخة 3)"…
      const copy = operation === 'create' && typeof data?.title === 'string' ? title.match(/^(.*\(نسخة)(?: \d+)?\)$/) : null
      for (let n = 2; dup && copy && n < 100; n++) {
        data.title = `${copy[1]} ${n})`
        where.title = { equals: data.title }
        dup = await taken()
      }
      if (dup) {
        throw new APIError(kind === 'project' ? `فيه مشروع متضاف قبل كده بنفس الاسم «${title}».` : `فيه وحدة متضافة قبل كده بنفس الاسم «${title}».`, 400, null, true)
      }
    }

    // map pin from the Google Maps link
    if (data && 'mapsLink' in data && data.mapsLink !== originalDoc?.mapsLink) {
      const c = await coordsFromLink(data.mapsLink)
      data.lat = c?.lat ?? null
      data.lng = c?.lng ?? null
    }

    // a unit inherits developer / area from its project
    if (kind === 'property' && data && merged.project && (!merged.developer || !merged.area)) {
      const p = await req.payload.findByID({ collection: 'projects', id: idOf(merged.project) as number, depth: 0, draft: true, overrideAccess: true, req, disableErrors: true })
      if (p) {
        if (!merged.developer && p.developer) data.developer = idOf(p.developer)
        if (!merged.area && p.area) data.area = idOf(p.area)
      }
    }

    // publish checklist
    if (human && data?._status === 'published') {
      const missing: string[] = []
      if (merged[priceKey(kind)] == null || merged[priceKey(kind)] === '') missing.push('السعر')
      if (!String(merged.permitNumber || '').trim()) missing.push('رقم التصريح (تراخيصي)')
      if (!String(merged.mapsLink || '').trim()) missing.push('لينك الخريطة')
      if (!merged.heroImage) missing.push('الصورة الرئيسية')
      if (Array.isArray(merged.aiFilled) && merged.aiFilled.length && !merged.aiReviewed) missing.push('مراجعة البيانات اللي ملاها الذكاء الاصطناعي (علّم «راجعت»)')
      if (missing.length) throw new APIError(`مش هينفع يتنشر قبل ما تكمّل: ${missing.join('، ')}. تقدر تحفظه مسودة لحد ما تكمّلهم.`, 400, null, true)
    }
    return data
  }

/** Every time a published price changes, keep the old one in the price history (for charts and "price dropped" e-mails). */
export const listingAfterChange =
  (kind: Kind): CollectionAfterChangeHook =>
  async ({ doc, req, context }) => {
    if (context?.skipPriceHistory || doc?._status !== 'published') return doc
    const price = doc[priceKey(kind)]
    if (price == null) return doc
    // compare with the last recorded price (a draft in between doesn't count)
    const last = await req.payload.find({ collection: 'price-history', where: { and: [{ kind: { equals: kind } }, { refId: { equals: doc.id } }] }, sort: '-date', limit: 1, depth: 0, overrideAccess: true, req })
    const before = last.docs[0]?.price
    if (price === before) return doc
    try {
      await req.payload.create({
        collection: 'price-history',
        overrideAccess: true,
        req,
        data: { kind, refId: doc.id, price, previous: before ?? null, purpose: kind === 'property' ? doc.purpose || 'sale' : 'sale', date: new Date().toISOString() },
      })
    } catch (err) {
      req.payload.logger.error({ err, msg: 'price history write failed' })
    }
    // price went down: members who ❤️ it and want e-mails «أول بأول» hear now (the rest get it in their digest)
    if (before != null && price < before) {
      try {
        const field = kind === 'project' ? 'favProjects' : 'favProperties'
        const fans = await req.payload.find({ collection: 'members', where: { and: [{ [field]: { contains: doc.id } }, { emailFrequency: { equals: 'instant' } }, { blocked: { not_equals: true } }] }, limit: 1000, depth: 0, pagination: false, overrideAccess: true, showHiddenFields: true, req })
        if (fans.docs.length) {
          const path = `/${kind === 'project' ? 'projects' : 'properties'}/${doc.slug}`
          await notifyN8n(req.payload, 'price.drop', {
            title: doc.title, before, now: price, url: siteUrl(path), urlEn: siteUrl(`/en${path}`),
            to: fans.docs.map((m: any) => ({ email: m.email, name: m.name || '', lang: m.lang || 'ar', unsubscribe: siteUrl(`/api/members/unsubscribe?t=${m.unsubscribeToken || ''}`) })),
          })
        }
      } catch (err) {
        req.payload.logger.error({ err, msg: 'price drop notify failed' })
      }
    }
    return doc
  }

/** «استنساخ» in the page menu: the copy gets its own name, since two listings may not share one. */
export const copyName =
  (word: string) =>
  ({ value }: { value?: unknown }) =>
    typeof value === 'string' && value.trim() ? `${value} (${word})` : value
