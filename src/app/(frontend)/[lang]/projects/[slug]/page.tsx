import { Gallery } from '@/components/site/Gallery'
import { safeJson } from '@/lib/security'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getPayloadClient, getSettings, noDbAtBuild } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { LeadForm } from '@/components/site/LeadForm'
import { Calculator } from '@/components/site/Calculator'
import { PlanCalc } from '@/components/site/PlanCalc'
import { ProjectCard } from '@/components/site/ProjectCard'
import { IcDownload, IcPin, IcWhatsApp } from '@/components/site/Icons'
import { asLang, lp, t, type Lang } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { MapEmbed } from '@/components/platform/MapEmbed'
import { WaButton } from '@/components/platform/WaButton'
import { PriceSpark } from '@/components/platform/PriceSpark'
import { ProjectDeals } from '@/components/platform/DealHistory'
import { RecordRecent } from '@/components/platform/Recent'
import { PropertyCard } from '@/components/site/PropertyCard'
import { bedsLabel, featureLabel, formatPrice, mediaSrcSet, mediaUrl, sizeLabel, statusLabel, typeLabel, waLink, formatNumber } from '@/lib/format'

export const revalidate = 60
type Params = Promise<{ slug: string; lang: string }>

async function getProject(slug: string, lang: Lang) {
  const payload = await getPayloadClient()
  const r = await payload.find({ collection: 'projects', overrideAccess: false, where: { slug: { equals: decodeURIComponent(slug) } }, limit: 1, depth: 2, locale: lang })
  return r.docs[0]
}

export async function generateStaticParams() {
  if (noDbAtBuild) return []
  const payload = await getPayloadClient()
  const r = await payload.find({ collection: 'projects', overrideAccess: false, limit: 1000, depth: 0, select: { slug: true } })
  return r.docs.flatMap((d) => [{ lang: 'ar', slug: d.slug || '' }, { lang: 'en', slug: d.slug || '' }])
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const tp = t(lang).project
  const p = await getProject(slug, lang)
  if (!p) return {}
  const area = typeof p.area === 'object' ? p.area?.name : ''
  const title = p.seo?.metaTitle || (area ? tp.in(p.title, area) : p.title)
  const description = p.seo?.metaDescription || p.summary || tp.metaDesc(p.title)
  const img = mediaUrl(p.seo?.ogImage || p.heroImage, 'hero')
  return { title, description, alternates: { canonical: lp(lang, `/projects/${p.slug}`), languages: { ar: `/projects/${p.slug}`, en: `/en/projects/${p.slug}` } }, openGraph: { title, description, images: img ? [img] : [] } }
}

const embed = (url?: string | null) => {
  if (!url) return null
  const yt = url.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`
  const vm = url.match(/vimeo\.com\/(\d+)/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`
  return null
}

export default async function ProjectPage({ params }: { params: Params }) {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const tp = t(lang).project
  const c = t(lang).card
  const L = (x: string) => lp(lang, x)
  const p = await getProject(slug, lang)
  if (!p) notFound()
  const s = await getSettings(lang)
  const payload = await getPayloadClient()
  const dev = typeof p.developer === 'object' ? p.developer : null
  const area = typeof p.area === 'object' ? p.area : null
  const gal = [p.heroImage, ...(p.gallery ?? []).map((g) => g.image)].filter((m) => mediaUrl(m, 'hero'))
  const imgs = gal.map((m) => mediaUrl(m, 'hero'))
  const brochure = typeof p.brochure === 'object' && p.brochure?.url ? p.brochure.url : undefined
  const video = embed(p.videoUrl)
  const plan = p.paymentPlan ?? []
  const planTotal = plan.reduce((a, b) => a + (b.percent || 0), 0)
  const shades = ['#FFFFFF', 'rgba(255,255,255,.62)', 'rgba(255,255,255,.34)', '#D9D9D9', '#878787', '#565656']
  const similar = await payload.find({
    collection: 'projects', overrideAccess: false, limit: 3, depth: 1, locale: lang,
    where: { and: [{ id: { not_equals: p.id } }, ...(area ? [{ area: { equals: area.id } }] : [{ status: { equals: p.status } }])] },
  })
  const wa = waLink(s.whatsapp, tp2(lang).wa.project(p.title))
  const x2 = tp2(lang)
  const [history, projectUnits] = await Promise.all([
    payload.find({ collection: 'price-history', where: { and: [{ kind: { equals: 'project' } }, { refId: { equals: p.id } }] }, sort: 'date', limit: 100, depth: 0 }),
    payload.find({ collection: 'properties', overrideAccess: false, where: { and: [{ project: { equals: p.id } }, { availability: { equals: 'available' } }] }, limit: 6, depth: 1, locale: lang, sort: 'price' }),
  ])
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: p.summary, image: imgs.slice(0, 5),
    brand: dev ? { '@type': 'Organization', name: dev.name } : undefined,
    offers: p.startingPrice ? { '@type': 'Offer', priceCurrency: 'AED', price: p.startingPrice, availability: 'https://schema.org/InStock' } : undefined,
  }
  const tabs = [
    ['overview', tp.overview], plan.length && ['payment', tp.payment], p.units?.length && ['units', tp.units],
    p.floorPlans?.length && ['plans', tp.plans], p.amenities?.length && ['amenities', tp.amenities], (p.mapEmbedUrl || p.lat != null || p.nearby?.length) && ['location', tp.location],
  ].filter(Boolean) as [string, string][]

  return (
    <Shell lang={lang}>
      <div className="container">
        <div className="p-top">
        <div className="crumbs"><Link href={L('/')}>{t(lang).nav.home}</Link> › <Link href={L('/projects')}>{t(lang).nav.projects}</Link>{area && <> › <Link href={L(`/areas/${area.slug}`)}>{area.name}</Link></>} › {p.title}</div>
        <div className="p-head">
          <div>
            <h1>{p.title}</h1>
            <div className="p-sub">
              {dev && <>{tp.by} <Link href={L(`/developers/${dev.slug}`)}><b>{dev.name}</b></Link></>}
              {area && <> · <IcPin style={{ width: 15, height: 15, verticalAlign: -2 }} /> {area.name}</>}
            </div>
            <div className="tags">
              <span className="tag gold">{statusLabel(p.status, lang)}</span>
              {(p.propertyTypes ?? []).map((t) => <span key={t} className="tag">{typeLabel(t, lang)}</span>)}
              {p.handover && <span className="tag">{tp.handover} {p.handover}</span>}
              {p.permitNumber && <span className="tag" title={x2.unit.permitHelp}>{x2.unit.permit}: <span dir="ltr">{p.permitNumber}</span></span>}
              {(p.features ?? []).map((f) => <span key={f} className="tag">{featureLabel(f, lang)}</span>)}
            </div>
          </div>
          <WaButton href={wa} kind="project" id={p.id} className="btn btn-wa"><IcWhatsApp /> {tp.askWa}</WaButton>
          <RecordRecent item={{ kind: 'project', slug: p.slug || '', title: p.title, img: mediaUrl(p.heroImage, 'card'), price: p.startingPrice ?? null, purpose: 'sale' }} />
        </div>
        {gal.length > 0 && <Gallery photos={gal.map((m, i) => ({ src: mediaUrl(m, 'hero'), srcSet: mediaSrcSet(m), alt: tp.photo(p.title, i + 1) }))} />}
        </div>

        <div className="p-body" style={imgs[0] ? ({ '--p-img': `url(${mediaUrl(gal[0], 'card')})` } as React.CSSProperties) : undefined}>
          <div>
            {p.status !== 'ready' && p.completionPercent != null && (
              <div className="pf-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.completionPercent} aria-label={x2.dev.avgDone}>
                <div><span>{lang === 'en' ? 'Construction progress' : 'نسبة الإنجاز'}</span><b dir="ltr">{p.completionPercent}%</b></div>
                <i style={{ width: `${Math.min(100, p.completionPercent)}%` }} />
              </div>
            )}
            <div className="facts">
              <div><small>{p.startingPrice ? tp.priceFrom : c.price}</small><b>{p.startingPrice ? formatPrice(p.startingPrice, lang) : c.onRequest}</b></div>
              {bedsLabel(p.bedroomsMin, p.bedroomsMax, lang) && <div><small>{tp.beds}</small><b>{bedsLabel(p.bedroomsMin, p.bedroomsMax, lang)}</b></div>}
              {sizeLabel(p.sizeFrom, p.sizeTo, lang) && <div><small>{tp.size}</small><b>{sizeLabel(p.sizeFrom, p.sizeTo, lang)}</b></div>}
              {(p.handover || p.status === 'ready') && <div><small>{tp.handover}</small><b>{p.handover || tp.ready}</b></div>}
            </div>
            <nav className="p-tabs">{tabs.map(([id, l]) => <a key={id} href={`#${id}`}>{l}</a>)}</nav>

            <section id="overview" className="p-sec">
              <div className="kicker">Overview</div>
              <h2>{tp.about}</h2>
              <div className="prose">{p.description ? <RichText data={p.description} /> : <p>{p.summary}</p>}</div>
              {!!p.highlights?.length && (
                <div className="highlights">{p.highlights.map((h) => <div key={h.id}><b>{h.title}</b>{h.text}</div>)}</div>
              )}
            </section>

            {video && <section className="p-sec"><h2>{tp.video}</h2><div className="video"><iframe src={video} title={p.title} allowFullScreen loading="lazy" /></div></section>}

            {!!plan.length && (
              <section id="payment" className="p-sec">
                <div className="plan">
                  <div className="kicker" style={{ color: 'var(--gold)' }}>Payment Plan</div>
                  <h2 style={{ margin: 0 }}>{tp.payment}</h2>
                  <div className="plan-bar">{plan.map((st, i) => <i key={st.id} style={{ width: `${(st.percent / (planTotal || 100)) * 100}%`, background: shades[i % shades.length] }} />)}</div>
                  <div className="plan-steps">{plan.map((st) => <div key={st.id}><b className="ltr">{st.percent}%</b>{st.label}</div>)}</div>
                  <PlanCalc price={p.startingPrice} steps={plan.map((st) => ({ label: st.label, percent: st.percent }))} />
                  <p className="plan-note">{tp.planNote}</p>
                </div>
              </section>
            )}

            {!!p.units?.length && (
              <section id="units" className="p-sec">
                <h2>{tp.unitsTitle}</h2>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table units-table">
                    <thead><tr>{tp.th.map((h) => <th key={h}>{h}</th>)}<th /></tr></thead>
                    <tbody>
                      {p.units.map((u) => (
                        <tr key={u.id}>
                          <td>{typeLabel(u.type, lang) || '—'}</td>
                          <td>{u.bedrooms === 0 ? t(lang).units.studio : u.bedrooms ?? '—'}</td>
                          <td>{u.size ? `${formatNumber(u.size)} ${t(lang).units.sqft}` : '—'}</td>
                          <td>{formatPrice(u.price, lang)}</td>
                          <td><a className="more" href={waLink(s.whatsapp, tp.unitMsg(typeLabel(u.type, lang), String(u.bedrooms ?? ''), p.title))} target="_blank" rel="noopener">{tp.askUnit}</a></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {!!p.floorPlans?.length && (
              <section id="plans" className="p-sec">
                <h2>{tp.plans}</h2>
                <Gallery plans photos={p.floorPlans.filter((f) => mediaUrl(f.image, 'hero')).map((f) => ({ src: mediaUrl(f.image, 'hero'), card: mediaUrl(f.image, 'card'), alt: f.label || tp.plan, label: f.label }))} />
              </section>
            )}

            {!!p.amenities?.length && (
              <section id="amenities" className="p-sec">
                <h2>{tp.amenTitle}</h2>
                <div className="amen">{p.amenities.map((a) => <span key={a.id} className="tag">{a.name}</span>)}</div>
              </section>
            )}

            <ProjectDeals projectId={p.id} lang={lang} />

            {(p.mapEmbedUrl || p.lat != null || !!p.nearby?.length) && (
              <section id="location" className="p-sec">
                <h2>{tp.location}</h2>
                {p.address && <p className="muted" style={{ marginBottom: 12 }}>{p.address}</p>}
                {p.mapEmbedUrl ? <div className="map"><iframe src={p.mapEmbedUrl} title={tp.mapOf(p.title)} loading="lazy" /></div> : <MapEmbed lat={p.lat} lng={p.lng} title={tp.mapOf(p.title)} />}
                {!!p.nearby?.length && <div className="amen" style={{ marginTop: 14 }}>{p.nearby.map((n) => <span key={n.id} className="tag">{n.place}{n.minutes ? ` · ${n.minutes} ${t(lang).units.minutes}` : ''}</span>)}</div>}
              </section>
            )}
          </div>

          <aside className="side">
            <div className="box">
              <small className="muted">{p.startingPrice ? tp.priceFrom : c.price}</small>
              <div className="price">{p.startingPrice ? formatPrice(p.startingPrice, lang) : c.onRequest}</div>
              {plan.length > 0 && <small className="muted">{tp.planShort} <span className="ltr">{plan.map((x) => x.percent).join('/')}</span></small>}
              <hr />
              <b id="book" style={{ display: 'block', marginBottom: 12 }}>{tp.bookTitle}</b>
              <LeadForm variant="viewing" projectId={p.id} />
              <WaButton href={wa} kind="project" id={p.id} className="btn btn-wa btn-block"><IcWhatsApp /> {tp.waBtn}</WaButton>
              {history.docs.length > 1 && <div style={{ marginTop: 16 }}><PriceSpark points={history.docs.map((h) => ({ date: h.date, price: h.price }))} label={x2.dev.prices} /></div>}
            </div>
            {brochure && (
              <div className="dl">
                <b style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}><IcDownload /> {tp.brochure}</b>
                <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>{tp.brochureSub}</p>
                <LeadForm variant="brochure" projectId={p.id} brochureUrl={brochure} />
              </div>
            )}
            <Calculator price={p.startingPrice} />
          </aside>
        </div>

        {projectUnits.docs.length > 0 && (
          <section style={{ paddingBottom: 30 }}>
            <div className="section-head"><div><h2 className="h2">{x2.dev.units.replace(lang === 'en' ? 'from this developer' : 'من المطوّر', lang === 'en' ? 'in this project' : 'في المشروع')}</h2><p className="section-sub">{lang === 'en' ? 'All available units in this project.' : 'كل الوحدات المتاحة في المشروع ده.'}</p></div></div>
            <div className="grid">{projectUnits.docs.map((u) => <PropertyCard key={u.id} p={u} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
          </section>
        )}
        {similar.docs.length > 0 && (
          <section style={{ paddingBottom: 80 }}>
            <div className="section-head"><div><h2 className="h2">{tp.similar}</h2><p className="section-sub">{lang === 'en' ? 'Projects close in price or area.' : 'مشاريع قريبة في السعر أو المنطقة.'}</p></div></div>
            <div className="grid">{similar.docs.map((x) => <ProjectCard key={x.id} p={x} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
          </section>
        )}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(jsonLd) }} />
      <div className="pf-sticky" role="region" aria-label={x2.unit.book}>
        <WaButton href={wa} kind="project" id={p.id} className="btn btn-wa"><IcWhatsApp /> {x2.unit.wa}</WaButton>
        {s.phone && <a className="btn btn-dark" href={`tel:${s.phone.replace(/\s/g, '')}`}>{x2.unit.call}</a>}
        <a className="btn btn-outline" href="#book">{x2.unit.book}</a>
      </div>
    </Shell>
  )
}
