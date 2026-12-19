import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectCard } from '@/components/site/ProjectCard'
import { PropertyCard } from '@/components/site/PropertyCard'
import { IcWhatsApp } from '@/components/site/Icons'
import { WaButton } from '@/components/platform/WaButton'
import { PriceSpark } from '@/components/platform/PriceSpark'
import { MapView } from '@/components/platform/MapView'
import { projectPins } from '@/lib/pins'
import { asLang, lp, t, type Lang } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { mediaUrl, waLink } from '@/lib/format'

export const revalidate = 60
// pages are built on first visit, then cached (cleared when the admin saves)
export function generateStaticParams() { return [] }
type Params = Promise<{ slug: string; lang: string }>
type SP = Promise<Record<string, string | undefined>>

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
export default async function DevPage({ params, searchParams }: { params: Params; searchParams: SP }) {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const x = tp2(lang).dev
  const d = await get(slug, lang)
  if (!d) notFound()
  const tab = (await searchParams).status || ''
  // independent reads run together, not one after another
  const [s, pins, all, units] = await Promise.all([
    getSettings(lang),
    projectPins(lang, { developer: { equals: d.id } }),
    cachedFind({ collection: 'projects', overrideAccess: false, where: { developer: { equals: d.id } }, limit: 200, depth: 1, locale: lang, sort: '-createdAt' }),
    cachedFind({ collection: 'properties', overrideAccess: false, where: { and: [{ developer: { equals: d.id } }, { availability: { equals: 'available' } }] }, limit: 6, depth: 1, locale: lang, sort: '-createdAt' }),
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
  const shown = tab ? all.docs.filter((p) => p.status === tab) : all.docs
  // one line per project that has at least two recorded prices
  const lines = ids
    .map((id) => ({ p: all.docs.find((q) => q.id === id)!, pts: history.docs.filter((h) => h.refId === id).map((h) => ({ date: h.date, price: h.price })) }))
    .filter((r) => r.pts.length > 1)
    .slice(0, 6)
  const logo = mediaUrl(d.logo, 'thumb')
  const wa = waLink(s.whatsapp, tp2(lang).wa.dev(d.name))
  const tabs: [string, string, number][] = [['', x.tabs.all, all.totalDocs], ['ready', x.tabs.ready, ready.length], ['offplan', x.tabs.offplan, ongoing.length], ['upcoming', x.tabs.upcoming, upcoming.length]]

  return (
    <Shell lang={lang}>
      <div className="page-title">
        <div className="container">
          <div className="crumbs" style={{ paddingTop: 0, marginBottom: 10 }}><Link href={lp(lang, '/developers')}>{t(lang).nav.developers}</Link> › {d.name}</div>
          <div className="pf-dev-head">
            {logo && <img src={logo} alt={d.name} className="pf-dev-logo" />}
            <div>
              <h1>{t(lang).devs.of(d.name)}</h1>
              {d.shortDescription && <p>{d.shortDescription}</p>}
              <ul className="pf-meta">
                {d.foundedYear && <li><small>{x.founded}</small><b>{d.foundedYear}</b></li>}
                {d.headquarters && <li><small>{x.hq}</small><b>{d.headquarters}</b></li>}
                {d.dldNumber && <li><small>{x.dld}</small><b dir="ltr">{d.dldNumber}</b></li>}
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="container" style={{ padding: '32px 0 90px' }}>
        <div className="pf-stats">
          <div><b>{ready.length}</b><small>{x.delivered}</small></div>
          <div><b>{ongoing.length}</b><small>{x.ongoing}</small></div>
          <div><b>{upcoming.length}</b><small>{x.upcoming}</small></div>
          {avgPct != null && <div><b dir="ltr">{avgPct}%</b><small>{x.avgDone}</small></div>}
        </div>

        {areas.length > 0 && (
          <section className="pf-sec">
            <h2 className="h3">{x.areas}</h2>
            <div className="pf-chips">{areas.map((a) => <Link key={a.id} className="chip" href={lp(lang, `/areas/${a.slug}`)}>{a.name}</Link>)}</div>
          </section>
        )}

        <section className="pf-sec">
          <div className="pf-sec-head">
            <h2 className="h3">{x.projects}</h2>
            <nav className="pf-tabs" aria-label={x.projects}>
              {tabs.filter(([, , n], i) => i === 0 || n > 0).map(([k, label, n]) => (
                <Link key={k} href={lp(lang, `/developers/${d.slug}${k ? `?status=${k}` : ''}`)} className={tab === k ? 'on' : ''} aria-current={tab === k ? 'page' : undefined} scroll={false}>{label} <span>{n}</span></Link>
              ))}
            </nav>
          </div>
          {shown.length ? (
            <div className="grid">{shown.map((p) => <ProjectCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
          ) : (
            <div className="empty"><b style={{ display: 'block', color: 'var(--ink)', fontSize: 18, marginBottom: 8 }}>{t(lang).areas.soon}</b>{t(lang).areas.soonSub}</div>
          )}
        </section>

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

        {d.description && <div className="prose" style={{ maxWidth: 820, marginTop: 40 }}><RichText data={d.description} /></div>}

        <div style={{ marginTop: 30 }}>
          <WaButton href={wa} kind="developer" id={d.id} className="btn btn-wa"><IcWhatsApp /> {tp2(lang).wa.dev(d.name).replace(/^مرحباً، |^Hello, /, '')}</WaButton>
        </div>
      </div>
    </Shell>
  )
}
