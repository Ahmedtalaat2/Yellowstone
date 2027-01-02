import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectGroups } from '@/components/platform/ProjectGroups'
import { PropertyCard } from '@/components/site/PropertyCard'
import { IcWhatsApp } from '@/components/site/Icons'
import { MapEmbed } from '@/components/platform/MapEmbed'
import { MapView } from '@/components/platform/MapView'
import { Change, fmtNum } from '@/components/platform/MarketBits'
import { AreaChart, BarChart, monthLabel } from '@/components/platform/MarketCharts'
import { boardRows, loadStats } from '@/lib/market'
import { projectPins } from '@/lib/pins'
import { FollowButton } from '@/components/platform/FollowButton'
import { CoverHero } from '@/components/platform/CoverHero'
import { WaButton } from '@/components/platform/WaButton'
import { AreaDeals } from '@/components/platform/DealHistory'
import { asLang, lp, t, type Lang } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { formatPrice, mediaUrl, waLink } from '@/lib/format'

export const revalidate = 60
// pages are built on first visit, then cached (cleared when the admin saves)
export function generateStaticParams() { return [] }
type Params = Promise<{ slug: string; lang: string }>

// cached like the other public pages (the status tab in the link makes this page run on every visit)
async function get(slug: string, lang: Lang) {
  return (await cachedFind({ collection: 'areas', where: { slug: { equals: decodeURIComponent(slug) } }, limit: 1, depth: 1, locale: lang })).docs[0]
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const x = t(lang).areas
  const a = await get(slug, lang)
  if (!a) return {}
  return { title: a.seo?.metaTitle || x.pageTitle(a.name), description: a.seo?.metaDescription || a.shortDescription || x.pageDesc(a.name), alternates: { canonical: lp(lang, `/areas/${a.slug}`), languages: { ar: `/areas/${a.slug}`, en: `/en/areas/${a.slug}` } } }
}

const avg = (ns: number[]) => (ns.length ? Math.round(ns.reduce((a, b) => a + b, 0) / ns.length) : null)

/** Area guide: what is built / being built / coming, prices and their change, services nearby, map, available units. */
export default async function AreaPage({ params }: { params: Params }) {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const x = t(lang).areas
  const y = tp2(lang).area
  const a = await get(slug, lang)
  if (!a) notFound()
  // independent reads run together, not one after another
  const [s, projects, units, stats, pins] = await Promise.all([
    getSettings(lang),
    cachedFind({ collection: 'projects', overrideAccess: false, where: { area: { equals: a.id } }, limit: 200, depth: 1, locale: lang, sort: '-createdAt' }),
    cachedFind({ collection: 'properties', overrideAccess: false, where: { area: { equals: a.id } }, limit: 200, depth: 1, locale: lang, sort: '-createdAt' }),
    loadStats({ area: { equals: a.id } }),
    projectPins(lang, { area: { equals: a.id } }),
  ])
  const by = (st: string) => projects.docs.filter((p) => p.status === st).length
  const avail = units.docs.filter((u) => u.availability === 'available')
  const sale = avail.filter((u) => u.purpose === 'sale' && u.price).map((u) => u.price as number)
  const rent = avail.filter((u) => u.purpose === 'rent' && u.price).map((u) => u.price as number)
  // price change in the area: first vs last recorded price of the projects here (only real recorded prices)
  const ids = projects.docs.map((p) => p.id)
  const hist = ids.length ? await cachedFind({ collection: 'price-history', where: { and: [{ kind: { equals: 'project' } }, { refId: { in: ids } }] }, sort: 'date', limit: 2000, depth: 0 }) : { docs: [] as { refId: number; price: number }[] }
  const changes = ids
    .map((id) => hist.docs.filter((h) => h.refId === id))
    .filter((h) => h.length > 1)
    .map((h) => (h[h.length - 1].price - h[0].price) / h[0].price)
  const change = changes.length ? (changes.reduce((q, c) => q + c, 0) / changes.length) * 100 : null
  const mSale = boardRows(stats, 'sale')[0]
  const mRent = boardRows(stats, 'rent')[0]
  const m = tp2(lang).market
  const services = a.services || []
  const kinds = [...new Set(services.map((sv) => sv.kind))]
  const wa = waLink(s.whatsapp, tp2(lang).wa.area(a.name))
  // cover: the area photo from the admin, else a project photo in the area, else the site photo
  const img = mediaUrl(a.image, 'hero') || projects.docs.map((p) => mediaUrl(p.heroImage, 'hero')).find(Boolean) || mediaUrl(s.heroImage, 'hero') || ''
  const imgS = mediaUrl(a.image, 'card') || projects.docs.map((p) => mediaUrl(p.heroImage, 'card')).find(Boolean) || mediaUrl(s.heroImage, 'card') || ''

  return (
    <Shell lang={lang}>
      <CoverHero img={img} imgSmall={imgS}>
        <div className="crumbs" style={{ paddingTop: 0, marginBottom: 10 }}><Link href={lp(lang, '/areas')}>{x.title}</Link> › {a.name}</div>
        <h1>{x.in(a.name)}</h1>
        {a.shortDescription ? <p>{a.shortDescription}</p> : <p>{x.count(projects.totalDocs)}</p>}
        <div className="cover-actions"><FollowButton kind="area" id={a.id} name={a.name} /></div>
      </CoverHero>

      <div className="container" style={{ padding: '32px 0 90px' }}>
        <h2 className="sr-only">{y.stats}</h2>
        <div className="pf-stats">
          <div><b>{projects.totalDocs}</b><small>{y.projects}</small></div>
          <div><b>{by('ready')}</b><small>{y.ready}</small></div>
          <div><b>{by('offplan')}</b><small>{y.offplan}</small></div>
          <div><b>{by('upcoming')}</b><small>{y.upcoming}</small></div>
          {avg(sale) != null && <div><b>{formatPrice(avg(sale), lang)}</b><small>{y.avgSale}</small></div>}
          {avg(rent) != null && <div><b>{formatPrice(avg(rent), lang)}</b><small>{y.avgRent}</small></div>}
          {change != null && <div><b dir="ltr" className={change >= 0 ? 'up' : 'down'}>{change >= 0 ? '▲ +' : '▼ '}{change.toFixed(1)}%</b><small>{y.change}</small></div>}
        </div>
        {(avg(sale) != null || change != null) && <p className="pf-source">{y.sourceNote}</p>}


        {(mSale || mRent) && (
          <section className="pf-sec mk-area">
            <div className="pf-sec-head"><h2 className="h3">{m.areaBlock}</h2><Link href={lp(lang, '/market')} className="chip">{m.nav}</Link></div>
            <div className="mk-tiles">
              {mSale && <div className="mk-tile"><span>{m.sale} · {m.perSqft}</span><b dir="ltr">{fmtNum(mSale.avgSqft || mSale.avgPrice)}</b><div className="mk-tile-row"><Change v={mSale.mom} /> <small>{m.mom}</small> <Change v={mSale.yoy} /> <small>{m.yoy}</small></div>
                <AreaChart h={110} title={m.perSqft} points={mSale.months.map((k, i) => ({ label: monthLabel(k, lang), value: mSale.valSeries[i] }))} /></div>}
              {mRent && <div className="mk-tile"><span>{m.avgRent}</span><b dir="ltr">{fmtNum(mRent.avgPrice)}</b><div className="mk-tile-row"><Change v={mRent.mom} /> <small>{m.mom}</small> <Change v={mRent.yoy} /> <small>{m.yoy}</small></div>
                <AreaChart h={110} color="#0EA5E9" title={m.avgRent} points={mRent.months.map((k, i) => ({ label: monthLabel(k, lang), value: mRent.valSeries[i] }))} /></div>}
              {mSale && <div className="mk-tile"><span>{m.deals} · <span dir="ltr">{mSale.month}</span></span><b dir="ltr">{fmtNum(mSale.count)}</b><div className="mk-tile-row"><Change v={mSale.mom} /> <small>{m.mom}</small></div>
                <BarChart h={110} title={m.deals} points={mSale.months.map((k, i) => ({ label: monthLabel(k, lang), value: mSale.countSeries[i] }))} /></div>}
              {mSale?.yieldPct != null && <div className="mk-tile"><span>{m.yield}</span><b dir="ltr">{mSale.yieldPct}%</b>
                <div className="mc-gauge"><i style={{ width: `${Math.min(100, (mSale.yieldPct / 12) * 100)}%` }} /></div><div className="mc-gauge-axis"><span>0%</span><span>12%</span></div></div>}
            </div>
            <p className="pf-source">{m.source}</p>
          </section>
        )}
        <AreaDeals areaId={a.id} lang={lang} />
        <ProjectGroups projects={projects.docs} lang={lang} whatsapp={s.whatsapp} phone={s.phone}
          empty={<div className="empty"><b style={{ display: 'block', color: 'var(--ink)', fontSize: 18, marginBottom: 8 }}>{x.soon}</b>{x.soonSub}</div>} />

        {avail.length > 0 && (
          <section className="pf-sec">
            <h2 className="h3">{y.units}</h2>
            <div className="grid">{avail.slice(0, 6).map((u) => <PropertyCard key={u.id} p={u} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
            {avail.length > 6 && <p style={{ marginTop: 16 }}><Link className="btn btn-dark" href={lp(lang, `/properties?area=${a.id}`)}>{tp2(lang).filters.results(avail.length)}</Link></p>}
          </section>
        )}

        {kinds.length > 0 && (
          <section className="pf-sec">
            <h2 className="h3">{y.services}</h2>
            <div className="pf-services">
              {kinds.map((k) => (
                <div key={k} className="pf-service">
                  <h3>{y.kinds[k] || k}</h3>
                  <ul>{services.filter((sv) => sv.kind === k).map((sv) => <li key={sv.id}>{sv.name}{sv.minutes ? <small> · {sv.minutes} {y.min}</small> : null}</li>)}</ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {pins.length > 0 ? (
          <section className="pf-sec">
            <h2 className="h3">{tp2(lang).map.areaMap}</h2>
            <MapView pins={pins} height={420} openLabel={tp2(lang).map.open} label={tp2(lang).map.areaMap} />
          </section>
        ) : a.lat != null && (
          <section className="pf-sec">
            <h2 className="h3">{y.map}</h2>
            <MapEmbed lat={a.lat} lng={a.lng} title={a.name} zoom={0.035} height={380} />
          </section>
        )}

        {a.description && <div className="prose" style={{ maxWidth: 820, marginTop: 40 }}><h2>{x.guide(a.name)}</h2><RichText data={a.description} /></div>}
        <div style={{ marginTop: 30 }}><WaButton href={wa} kind="area" id={a.id} className="btn btn-wa"><IcWhatsApp /> {tp2(lang).unit.wa}</WaButton></div>
      </div>
    </Shell>
  )
}
