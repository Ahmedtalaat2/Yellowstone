import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectGroups } from '@/components/platform/ProjectGroups'
import { PropertyCard } from '@/components/site/PropertyCard'
import { IcWhatsApp } from '@/components/site/Icons'
import { FollowButton } from '@/components/platform/FollowButton'
import { CoverHero } from '@/components/platform/CoverHero'
import { WaButton } from '@/components/platform/WaButton'
import { PriceSpark } from '@/components/platform/PriceSpark'
import { MapView } from '@/components/platform/MapView'
import { projectPins } from '@/lib/pins'
import { asLang, lp, t, type Lang } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { mediaUrl, waLink } from '@/lib/format'
import { Change, fmtNum } from '@/components/platform/MarketBits'
import { AreaChart, CompareBars, monthLabel } from '@/components/platform/MarketCharts'
import { boardRows, loadStats } from '@/lib/market'

export const revalidate = 60
// pages are built on first visit, then cached (cleared when the admin saves)
export function generateStaticParams() { return [] }
type Params = Promise<{ slug: string; lang: string }>

// cached like the other public pages (the status tab in the link makes this page run on every visit)
async function get(slug: string, lang: Lang) {
  return (await cachedFind({ collection: 'developers', where: { slug: { equals: decodeURIComponent(slug) } }, limit: 1, depth: 1, locale: lang })).docs[0]
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const x = t(lang).devs
  const d = await get(slug, lang)
  if (!d) return {}
  return { title: d.seo?.metaTitle || x.of(d.name), description: d.seo?.metaDescription || d.shortDescription || x.pageDesc(d.name), alternates: { canonical: lp(lang, `/developers/${d.slug}`), languages: { ar: `/developers/${d.slug}`, en: `/en/developers/${d.slug}` } } }
}

/** Developer profile: who they are, what they delivered / are building / will launch, where, prices over time, units for sale. */
export default async function DevPage({ params }: { params: Params }) {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const x = tp2(lang).dev
  const d = await get(slug, lang)
  if (!d) notFound()
  // independent reads run together, not one after another
  const [s, pins, all, units] = await Promise.all([
    getSettings(lang),
    projectPins(lang, { developer: { equals: d.id } }),
    cachedFind({ collection: 'projects', overrideAccess: false, where: { developer: { equals: d.id } }, limit: 200, depth: 1, locale: lang, sort: '-createdAt' }),
    cachedFind({ collection: 'properties', overrideAccess: false, where: { and: [{ developer: { equals: d.id } }, { availability: { equals: 'available' } }] }, limit: 60, depth: 1, locale: lang, sort: '-createdAt' }),
  ])
  const ids = all.docs.map((p) => p.id)
  const history = ids.length ? await cachedFind({ collection: 'price-history', where: { and: [{ kind: { equals: 'project' } }, { refId: { in: ids } }] }, sort: 'date', limit: 1000, depth: 0 }) : { docs: [] as { refId: number; date: string; price: number }[] }
  const by = (st: string) => all.docs.filter((p) => p.status === st)
  const ready = by('ready')
  const ongoing = by('offplan')
  const upcoming = by('upcoming')
  const withPct = ongoing.filter((p) => p.completionPercent != null)
  const avgPct = withPct.length ? Math.round(withPct.reduce((a, p) => a + (p.completionPercent || 0), 0) / withPct.length) : null
  const areas = [...new Map(all.docs.map((p) => (typeof p.area === 'object' && p.area ? [p.area.id, p.area] : null)).filter(Boolean) as [number, { id: number; name: string; slug?: string | null }][]).values()]
  // one line per project that has at least two recorded prices
  const lines = ids
    .map((id) => ({ p: all.docs.find((q) => q.id === id)!, pts: history.docs.filter((h) => h.refId === id).map((h) => ({ date: h.date, price: h.price })) }))
    .filter((r) => r.pts.length > 1)
    .slice(0, 6)
  // market of the areas this developer builds in (official DLD figures, per area)
  const areaIds = areas.map((a) => a.id)
  const areaMarket = areaIds.length ? boardRows(await loadStats({ area: { in: areaIds } }), 'sale').filter((r) => r.areaId != null && areaIds.includes(r.areaId)).slice(0, 6) : []
  const logo = mediaUrl(d.logo, 'thumb')
  // cover: the developer photo from the admin, else one of their project photos, else the site photo
  const cover = mediaUrl((d as { cover?: unknown }).cover as never, 'hero') || all.docs.map((p) => mediaUrl(p.heroImage, 'hero')).find(Boolean) || mediaUrl(s.heroImage, 'hero') || ''
  const coverS = mediaUrl((d as { cover?: unknown }).cover as never, 'card') || all.docs.map((p) => mediaUrl(p.heroImage, 'card')).find(Boolean) || mediaUrl(s.heroImage, 'card') || ''
  const wa = waLink(s.whatsapp, tp2(lang).wa.dev(d.name))

  return (
    <Shell lang={lang}>
      <CoverHero img={cover} imgSmall={coverS}>
        <div className="crumbs" style={{ paddingTop: 0, marginBottom: 10 }}><Link href={lp(lang, '/developers')}>{t(lang).nav.developers}</Link> › {d.name}</div>
        <div className="pf-dev-head">
          {logo && <img src={logo} alt={d.name} className="pf-dev-logo" />}
          <div>
            <h1>{d.name}</h1>
            {d.shortDescription && <p>{d.shortDescription}</p>}
          </div>
        </div>
        <ul className="pf-meta">
          {d.foundedYear && <li><small>{x.founded}</small><b dir="ltr">{d.foundedYear}</b></li>}
          {d.headquarters && <li><small>{x.hq}</small><b>{d.headquarters}</b></li>}
          {d.dldNumber && <li><small>{x.dld}</small><b dir="ltr">{d.dldNumber}</b></li>}
          <li><small>{lang === 'en' ? 'Projects' : 'المشاريع'}</small><b>{all.totalDocs}</b></li>
          <li><small>{lang === 'en' ? 'Units for sale or rent' : 'وحدات متاحة'}</small><b>{units.totalDocs}</b></li>
        </ul>
        <div className="cover-actions"><FollowButton kind="developer" id={d.id} name={d.name} /></div>
      </CoverHero>

      <div className="container" style={{ padding: '32px 0 90px' }}>
        <div className="pf-stats">
          {d.foundedYear && <div><b dir="ltr">{d.foundedYear}</b><small>{x.founded}</small></div>}
          <div><b>{ready.length}</b><small>{x.delivered}</small></div>
          <div><b>{ongoing.length}</b><small>{x.ongoing}</small></div>
          <div><b>{upcoming.length}</b><small>{x.upcoming}</small></div>
          {avgPct != null && <div><b dir="ltr">{avgPct}%</b><small>{x.avgDone}</small></div>}
        </div>

        {(all.docs.length > 0 || areaMarket.length > 0) && (
          <section className="pf-sec">
            <h2 className="h3">{lang === 'en' ? 'Developer at a glance' : 'المطوّر بالأرقام'}</h2>
            <div className="dev-insights">
              {all.docs.length > 0 && (
                <div className="dev-ins-card">
                  <span>{lang === 'en' ? 'Projects by stage' : 'المشاريع حسب المرحلة'}</span>
                  <b>{all.totalDocs}</b>
                  <CompareBars items={[
                    { label: x.delivered, value: ready.length, on: true },
                    { label: x.ongoing, value: ongoing.length },
                    { label: x.upcoming, value: upcoming.length },
                  ]} />
                </div>
              )}
              {withPct.length > 0 && (
                <div className="dev-ins-card">
                  <span>{x.avgDone}</span>
                  <b dir="ltr">{avgPct}%</b>
                  <CompareBars max={100} suffix="%" items={withPct.slice(0, 5).map((p, i) => ({ label: String(p.title), value: p.completionPercent ?? null, on: i === 0 }))} />
                </div>
              )}
              {areaMarket.map((r) => (
                <div className="dev-ins-card" key={r.areaKey}>
                  <span>{(lang === 'en' ? r.nameEn || r.nameAr : r.nameAr || r.nameEn) || ''} · {lang === 'en' ? 'AED / sqft' : 'درهم / قدم'}</span>
                  <b dir="ltr">{fmtNum(r.avgSqft)}</b>
                  <div className="mk-tile-row"><Change v={r.mom} /> <small>{lang === 'en' ? 'vs last month' : 'عن الشهر اللي فات'}</small></div>
                  <AreaChart h={80} title={String(r.nameAr || r.nameEn || '')} points={r.months.map((m, i) => ({ label: monthLabel(m, lang), value: r.valSeries[i] }))} />
                </div>
              ))}
            </div>
            {areaMarket.length > 0 && <p className="pf-source">{tp2(lang).market.source}</p>}
          </section>
        )}

        {d.description && (
          <section className="pf-sec pf-about">
            <h2 className="h3">{lang === 'en' ? `About ${d.name}` : `نبذة عن ${d.name}`}</h2>
            <div className="prose"><RichText data={d.description} /></div>
          </section>
        )}

        {areas.length > 0 && (
          <section className="pf-sec">
            <h2 className="h3">{x.areas}</h2>
            <div className="pf-chips">{areas.map((a) => <Link key={a.id} className="chip" href={lp(lang, `/areas/${a.slug}`)}>{a.name}</Link>)}</div>
          </section>
        )}

        <ProjectGroups projects={all.docs} lang={lang} whatsapp={s.whatsapp} phone={s.phone}
          empty={<div className="empty"><b style={{ display: 'block', color: 'var(--ink)', fontSize: 18, marginBottom: 8 }}>{t(lang).areas.soon}</b>{t(lang).areas.soonSub}</div>} />

        {lines.length > 0 && (
          <section className="pf-sec">
            <h2 className="h3">{x.prices}</h2>
            <div className="pf-spark-grid">{lines.map((r) => <PriceSpark key={r.p.id} points={r.pts} label={r.p.title} />)}</div>
          </section>
        )}

        <section className="pf-sec">
          <h2 className="h3">{x.units}</h2>
          {units.docs.length ? <div className="grid">{units.docs.map((u) => <PropertyCard key={u.id} p={u} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div> : <p className="muted">{x.noUnits}</p>}
        </section>

        {pins.length > 0 && (
          <section className="pf-sec">
            <h2 className="h3">{tp2(lang).map.devMap}</h2>
            <MapView pins={pins} height={420} openLabel={tp2(lang).map.open} label={tp2(lang).map.devMap} />
          </section>
        )}


        <div style={{ marginTop: 30 }}>
          <WaButton href={wa} kind="developer" id={d.id} className="btn btn-wa"><IcWhatsApp /> {tp2(lang).wa.dev(d.name).replace(/^مرحباً، |^Hello, /, '')}</WaButton>
        </div>
      </div>
    </Shell>
  )
}
