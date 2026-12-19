import { unstable_cache } from 'next/cache'
import { getPayloadClient } from './payload'
import { statusLabel, typeLabel } from './format'
import { boardRows, loadStats } from './market'
import type { Lang } from './i18n'

type Any = Record<string, any>
const name = (v: unknown) => (v && typeof v === 'object' ? (v as Any).name || (v as Any).title || '' : '')
const num = (n?: number | null) => (n == null ? '' : new Intl.NumberFormat('en-US').format(n))
const clean = (s?: string | null) => (s || '').replace(/\s+/g, ' ').trim()

/**
 * Everything the chat is allowed to know, as compact text lines built ONLY from the dashboard
 * (published items) and the official market figures. Cached 10 minutes and cleared on every save.
 */
export async function buildCatalog(lang: Lang) {
  const payload = await getPayloadClient()
  const common = { depth: 1, locale: lang, overrideAccess: false, pagination: false } as const
  const [projects, units, areas, devs, stats] = await Promise.all([
    payload.find({ collection: 'projects', ...common, limit: 500, where: { _status: { equals: 'published' } } }),
    payload.find({ collection: 'properties', ...common, limit: 800, where: { and: [{ _status: { equals: 'published' } }, { availability: { equals: 'available' } }] } }),
    payload.find({ collection: 'areas', ...common, limit: 300 }),
    payload.find({ collection: 'developers', ...common, limit: 300 }),
    loadStats().catch(() => []),
  ])
  const en = lang === 'en'
  const P = (projects.docs as Any[]).map((p) =>
    [
      `P${p.id}`, p.title, `slug=${p.slug}`, statusLabel(p.status, lang),
      name(p.area) && `area=${name(p.area)}`, name(p.developer) && `developer=${name(p.developer)}`,
      p.startingPrice ? `from AED ${num(p.startingPrice)}` : 'price on request',
      p.handover && `handover ${p.handover}`, p.completionPercent != null && p.status !== 'ready' && `completion ${p.completionPercent}%`,
      (p.propertyTypes || []).length && `types ${(p.propertyTypes as string[]).map((t) => typeLabel(t, lang)).join('/')}`,
      p.bedroomsMin != null && `beds ${p.bedroomsMin === 0 ? 'studio' : p.bedroomsMin}-${p.bedroomsMax ?? p.bedroomsMin}`,
      (p.paymentPlan || []).length && `payment plan ${(p.paymentPlan as Any[]).map((x) => `${x.label} ${x.percent}%`).join(', ')}`,
      p.permitNumber && `permit ${p.permitNumber}`,
      clean(p.summary),
    ].filter(Boolean).join(' | '),
  )
  const U = (units.docs as Any[]).map((u) =>
    [
      `U${u.id}`, u.title, `slug=${u.slug}`, u.purpose === 'rent' ? (en ? 'for rent (yearly)' : 'للإيجار سنوي') : en ? 'for sale' : 'للبيع',
      typeLabel(u.type, lang), u.bedrooms != null && (u.bedrooms === 0 ? 'studio' : `${u.bedrooms} beds`), u.size && `${num(u.size)} sqft`,
      u.price ? `AED ${num(u.price)}` : 'price on request', u.serviceCharge && `service charge AED ${num(u.serviceCharge)}/sqft`,
      name(u.project) && `project=P${(u.project as Any).id} ${name(u.project)}`, name(u.area) && `area=${name(u.area)}`,
      u.completion === 'offplan' ? 'off-plan' : 'ready', u.permitNumber && `permit ${u.permitNumber}`,
    ].filter(Boolean).join(' | '),
  )
  const A = (areas.docs as Any[]).map((a) =>
    [
      `A${a.id}`, a.name, `slug=${a.slug}`, clean(a.shortDescription),
      (a.services || []).length && `services: ${(a.services as Any[]).map((s) => `${s.kind}:${s.name}${s.minutes ? ` ${s.minutes}min` : ''}`).join('; ')}`,
    ].filter(Boolean).join(' | '),
  )
  const D = (devs.docs as Any[]).map((d) =>
    [`D${d.id}`, d.name, `slug=${d.slug}`, d.foundedYear && `founded ${d.foundedYear}`, d.headquarters && `HQ ${d.headquarters}`, clean(d.shortDescription)].filter(Boolean).join(' | '),
  )
  const sale = boardRows(stats as never, 'sale')
  const rent = new Map(boardRows(stats as never, 'rent').map((r) => [r.areaKey, r]))
  const M = sale.map((r) =>
    [`${r.areaKey}`, `month ${r.month}`, r.avgSqft && `sale AED ${num(r.avgSqft)}/sqft`, r.yoy != null && `yearly ${r.yoy}%`, `${r.count} deals`, rent.get(r.areaKey)?.avgPrice && `avg yearly rent AED ${num(rent.get(r.areaKey)!.avgPrice)}`, r.yieldPct != null && `gross yield ${r.yieldPct}%`].filter(Boolean).join(' | '),
  )
  return [
    '## PROJECTS', ...P, '', '## AVAILABLE UNITS', ...U, '', '## AREAS', ...A, '', '## DEVELOPERS', ...D,
    '', '## OFFICIAL MARKET FIGURES (Dubai Land Department open data, monthly)', ...(M.length ? M : ['none yet']),
  ].join('\n')
}

export const chatCatalog = (lang: Lang) => unstable_cache(() => buildCatalog(lang), ['chat-catalog', lang], { tags: ['site'], revalidate: 600 })()
