import type { Where } from 'payload'
import { cachedFind } from './payload'
import { mediaUrl, statusLabel } from './format'
import { lp, type Lang } from './i18n'
import type { Pin } from '@/components/platform/MapView'

/** Published projects that have a location, as map pins. */
export async function projectPins(lang: Lang, where?: Where): Promise<Pin[]> {
  const res = await cachedFind({
    collection: 'projects',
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
      lat: p.lat,
      lng: p.lng,
      title: p.title,
      href: lp(lang, `/projects/${p.slug}`),
      status: p.status || undefined,
      sub: [statusLabel(p.status, lang), typeof p.area === 'object' ? p.area?.name : '', typeof p.developer === 'object' ? p.developer?.name : ''].filter(Boolean).join(' · '),
      img: mediaUrl(p.heroImage, 'thumb') || undefined,
    }))
}
