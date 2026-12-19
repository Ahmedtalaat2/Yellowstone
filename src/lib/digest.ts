import type { Payload, Where } from 'payload'
import { clean, whereOf } from './unitFilters'
import { siteUrl } from './notify'

type Any = Record<string, any>
const DAY = 864e5
const every: Record<string, number> = { instant: 1, weekly: 7, monthly: 30 }
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as Any).id : v)
const unitCard = (u: Any, lang: string) => ({ id: u.id, title: u.title, price: u.price ?? null, purpose: u.purpose, url: siteUrl(`${lang === 'en' ? '/en' : ''}/properties/${u.slug}`), image: u.heroImage?.sizes?.card?.url ? siteUrl(u.heroImage.sizes.card.url) : null })

/**
 * The e-mail each member is due (n8n sends it). Only real changes, never filler:
 *  - price drops on what they ❤️
 *  - new units in their top areas (matching sale/rent and beds when we know them)
 *  - new units matching each saved search
 * A member with nothing new gets nothing.
 */
export async function buildDigests(payload: Payload) {
  const now = Date.now()
  const members = (await payload.find({ collection: 'members', where: { and: [{ emailFrequency: { not_equals: 'off' } }, { blocked: { not_equals: true } }] }, limit: 5000, depth: 0, pagination: false, overrideAccess: true, showHiddenFields: true })).docs as Any[]
  const out: Any[] = []
  for (const m of members) {
    const days = every[m.emailFrequency || 'weekly'] || 7
    const last = m.lastDigestAt ? new Date(m.lastDigestAt).getTime() : new Date(m.createdAt).getTime()
    if (now - last < days * DAY - 3600e3) continue
    const since = new Date(last).toISOString()
    const lang = m.lang === 'en' ? 'en' : 'ar'

    // price drops on favourites
    const favU = (m.favProperties || []).map(idOf)
    const favP = (m.favProjects || []).map(idOf)
    const or: Where[] = []
    if (favU.length) or.push({ and: [{ kind: { equals: 'property' } }, { refId: { in: favU } }] })
    if (favP.length) or.push({ and: [{ kind: { equals: 'project' } }, { refId: { in: favP } }] })
    const drops = or.length ? (await payload.find({ collection: 'price-history', where: { and: [{ date: { greater_than: since } }, { or }] }, limit: 50, depth: 0, overrideAccess: true })).docs.filter((h: Any) => h.previous && h.price < h.previous) : []
    const priceDrops: Any[] = []
    for (const h of drops as Any[]) {
      const col = h.kind === 'project' ? 'projects' : 'properties'
      const d = await payload.findByID({ collection: col, id: h.refId, depth: 1, locale: lang, overrideAccess: false, disableErrors: true }) as Any
      if (d) priceDrops.push({ title: d.title, url: siteUrl(`${lang === 'en' ? '/en' : ''}/${col}/${d.slug}`), before: h.previous, now: h.price })
    }

    // new units in their top areas
    const i = m.interests || {}
    const areas = (i.areas || []).map((a: Any) => a.id).slice(0, 3)
    const and: Where[] = [{ createdAt: { greater_than: since } }, { availability: { equals: 'available' } }]
    if (i.purpose) and.push({ purpose: { equals: i.purpose } })
    const newUnits = areas.length
      ? (await payload.find({ collection: 'properties', where: { and: [...and, { area: { in: areas } }] }, limit: 6, depth: 1, locale: lang, overrideAccess: false, sort: '-createdAt' })).docs.map((u) => unitCard(u, lang))
      : []

    // saved searches
    const searches: Any[] = []
    for (const s of m.savedSearches || []) {
      const f = clean(Object.fromEntries(new URLSearchParams(s.query || '')))
      const w = whereOf(f)
      const sinceS = s.lastSentAt || since
      const r = await payload.find({ collection: 'properties', where: { and: [w, { createdAt: { greater_than: sinceS } }] }, limit: 6, depth: 1, locale: lang, overrideAccess: false, sort: '-createdAt' })
      if (r.docs.length) searches.push({ label: s.label, url: siteUrl(`${lang === 'en' ? '/en' : ''}/properties?${s.query}`), units: r.docs.map((u) => unitCard(u, lang)) })
    }

    if (!priceDrops.length && !newUnits.length && !searches.length) continue
    out.push({ id: m.id, email: m.email, name: m.name || '', lang, frequency: m.emailFrequency, unsubscribe: siteUrl(`/api/members/unsubscribe?t=${m.unsubscribeToken || ''}`), account: siteUrl(`${lang === 'en' ? '/en' : ''}/account`), priceDrops, newUnits, searches })
  }
  return { generatedAt: new Date().toISOString(), count: out.length, members: out }
}
