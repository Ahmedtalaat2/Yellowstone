import type { Where } from 'payload'
import { cachedFind } from './payload'
import { formatPrice, mediaUrl, statusLabel } from './format'
import { lp, type Lang } from './i18n'
import type { Pin } from '@/components/platform/MapView'

/** Published projects that have a location, as map pins. */
export async function projectPins(lang: Lang, where?: Where): Promise<Pin[]> {
  const res = await cachedFind({
    collection: 'projects',
    overrideAccess: false, // never a draft
    where: { and: [{ lat: { exists: true } }, { lng: { exists: true } }, ...(where ? [where] : [])] },
    limit: 1000,
    depth: 1,
    locale: lang,
    pagination: false,
    select: { title: true, slug: true, lat: true, lng: true, status: true, heroImage: true, area: true, developer: true } as never,
  })
  return (res.docs as unknown as Record<string, any>[])
    .filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number')
    .map((p) => ({
      id: `p${p.id}`,
      lat: p.lat,
      lng: p.lng,
      title: p.title,
      href: lp(lang, `/projects/${p.slug}`),
      status: p.status || undefined,
      sub: [statusLabel(p.status, lang), typeof p.area === 'object' ? p.area?.name : '', typeof p.developer === 'object' ? p.developer?.name : ''].filter(Boolean).join(' · '),
      img: mediaUrl(p.heroImage, 'thumb') || undefined,
    }))
}

/** Units on the map: the unit's own point, else its project's. */
export async function unitPins(lang: Lang, where: Where): Promise<Pin[]> {
  const res = await cachedFind({
    collection: 'properties', overrideAccess: false, where, limit: 1000, depth: 1, locale: lang, pagination: false,
    select: { title: true, slug: true, lat: true, lng: true, price: true, purpose: true, heroImage: true, area: true, project: true } as never,
  })
  return (res.docs as unknown as Record<string, any>[]).flatMap((p) => {
    const at = typeof p.lat === 'number' && typeof p.lng === 'number' ? p : p.project
    if (typeof at?.lat !== 'number' || typeof at?.lng !== 'number') return []
    return [{
      id: `u${p.id}`, lat: at.lat, lng: at.lng, title: p.title, href: lp(lang, `/properties/${p.slug}`),
      sub: [formatPrice(p.price, lang), typeof p.area === 'object' ? p.area?.name : ''].filter(Boolean).join(' · '),
      img: mediaUrl(p.heroImage, 'thumb') || undefined,
    }]
  })
}
