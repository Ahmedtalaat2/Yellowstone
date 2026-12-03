import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getPayloadClient, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { LeadForm } from '@/components/site/LeadForm'
import { PropertyCard } from '@/components/site/PropertyCard'
import { IcPin, IcWhatsApp } from '@/components/site/Icons'
import { asLang, lp, t, type Lang } from '@/lib/i18n'
import { formatNumber, formatPrice, mediaUrl, typeLabel, waLink } from '@/lib/format'

// Built on first visit, then cached (new units work too; saving in the admin clears the cache).
export const revalidate = 60
export function generateStaticParams() { return [] }
type Params = Promise<{ slug: string; lang: string }>

async function getProperty(slug: string, lang: Lang) {
  const payload = await getPayloadClient()
  const r = await payload.find({ collection: 'properties', overrideAccess: false, where: { slug: { equals: decodeURIComponent(slug) } }, limit: 1, depth: 2, locale: lang })
  return r.docs[0]
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const p = await getProperty(slug, lang)
  if (!p) return {}
  const title = p.seo?.metaTitle || p.title
  const description = p.seo?.metaDescription || p.summary || t(lang).prop.metaDesc
  const img = mediaUrl(p.seo?.ogImage || p.heroImage, 'hero')
  return { title, description, alternates: { canonical: lp(lang, `/properties/${p.slug}`), languages: { ar: `/properties/${p.slug}`, en: `/en/properties/${p.slug}` } }, openGraph: { title, description, images: img ? [img] : [] } }
}

const embed = (url?: string | null) => {
  if (!url) return null
  const yt = url.match(/(?:youtu\.be\/|v=|shorts\/)([\w-]{11})/)
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`
  const vm = url.match(/vimeo\.com\/(\d+)/)
  if (vm) return `https://player.vimeo.com/video/${vm[1]}`
  return null
}

export default async function PropertyPage({ params }: { params: Params }) {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const tp = t(lang).prop
  const c = t(lang).card
  const u = t(lang).units
  const L = (x: string) => lp(lang, x)
  const p = await getProperty(slug, lang)
  if (!p) notFound()
  const s = await getSettings(lang)
  const payload = await getPayloadClient()
  const area = typeof p.area === 'object' ? p.area : null
  const project = typeof p.project === 'object' ? p.project : null
  const imgs = [p.heroImage, ...(p.gallery ?? []).map((g) => g.image)].map((m) => mediaUrl(m, 'hero')).filter(Boolean)
  const video = embed(p.videoUrl)
  const wa = waLink(s.whatsapp, tp.wa(p.title))
  const beds = p.bedrooms === 0 ? u.studio : p.bedrooms ? String(p.bedrooms) : ''
  const price = p.price ? formatPrice(p.price, lang) : c.onRequest
  const taken = p.availability && p.availability !== 'available'
  const others = await payload.find({ collection: 'properties', overrideAccess: false, limit: 3, depth: 1, locale: lang, where: { id: { not_equals: p.id } }, sort: '-createdAt' })

  return (
    <Shell lang={lang}>
      <div className="container">
        <div className="crumbs"><Link href={L('/')}>{t(lang).nav.home}</Link> › <Link href={L('/properties')}>{tp.nav}</Link> › {p.title}</div>
        <div className="p-head">
          <div>
            <h1>{p.title}</h1>
            <div className="p-sub">
              {area && <><IcPin style={{ width: 15, height: 15, verticalAlign: -2 }} /> {area.name}</>}
              {project && <> · {tp.inProject} <Link href={L(`/projects/${project.slug}`)}><b>{project.title}</b></Link></>}
            </div>
            <div className="tags">
              <span className="tag gold">{p.purpose === 'rent' ? tp.rent : tp.sale}</span>
              <span className="tag">{typeLabel(p.type, lang)}</span>
              <span className="tag">{p.completion === 'offplan' ? tp.offplan : tp.ready}</span>
              {taken && <span className="tag">{tp.avail[p.availability as string]}</span>}
              {p.refNo && <span className="tag">{tp.ref} {p.refNo}</span>}
            </div>
          </div>
          <a href={wa} target="_blank" rel="noopener" className="btn btn-wa"><IcWhatsApp /> {tp.ask}</a>
        </div>
        {imgs.length > 0 && (
          <div className="gallery">
            {imgs.slice(0, 5).map((src, i) => (
              <a key={i} href={src} target="_blank" rel="noopener"><img src={src} alt={`${p.title} ${i + 1}`} loading={i ? 'lazy' : 'eager'} /></a>
            ))}
          </div>
        )}

        <div className="p-body" style={imgs[0] ? ({ '--p-img': `url(${imgs[0]})` } as React.CSSProperties) : undefined}>
          <div>
            <div className="facts">
              <div><small>{p.purpose === 'rent' ? `${c.price} (${tp.yearly})` : c.price}</small><b>{price}</b></div>
              {beds && <div><small>{tp.beds}</small><b>{beds}</b></div>}
              {p.bathrooms ? <div><small>{tp.baths}</small><b>{p.bathrooms}</b></div> : null}
              {p.size ? <div><small>{tp.size}</small><b>{formatNumber(p.size)} {u.sqft}</b></div> : null}
            </div>

            <section className="p-sec">
              <h2>{tp.about}</h2>
              <div className="prose">{p.description ? <RichText data={p.description} /> : <p>{p.summary}</p>}</div>
            </section>

            {!!p.features?.length && (
              <section className="p-sec">
                <h2>{tp.features}</h2>
                <div className="amen">{p.features.map((f) => <span key={f.id} className="tag">{f.name}</span>)}</div>
              </section>
            )}

            {video && <section className="p-sec"><h2>{tp.video}</h2><div className="video"><iframe src={video} title={p.title} allowFullScreen loading="lazy" /></div></section>}

            {(p.address || p.mapsLink) && (
              <section className="p-sec">
                <h2>{tp.location}</h2>
                {p.address && <p className="muted" style={{ marginBottom: 12 }}>{p.address}</p>}
                {p.mapsLink && <a className="btn btn-dark" href={p.mapsLink} target="_blank" rel="noopener"><IcPin /> {tp.openMap}</a>}
              </section>
            )}
          </div>

          <aside className="side">
            <div className="box">
              <small className="muted">{p.purpose === 'rent' ? `${c.price} (${tp.yearly})` : c.price}</small>
              <div className="price">{price}</div>
              <hr />
              <b style={{ display: 'block', marginBottom: 12 }}>{tp.book}</b>
              <LeadForm variant="viewing" propertyId={p.id} projectId={project?.id} />
              <a href={wa} target="_blank" rel="noopener" className="btn btn-wa btn-block" style={{ marginTop: 10 }}><IcWhatsApp /> {t(lang).project.waBtn}</a>
            </div>
          </aside>
        </div>

        {others.docs.length > 0 && (
          <section style={{ paddingBottom: 80 }}>
            <div className="section-head"><h2 className="h2">{tp.similar}</h2></div>
            <div className="grid">{others.docs.map((x) => <PropertyCard key={x.id} p={x} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
          </section>
        )}
      </div>
    </Shell>
  )
}
