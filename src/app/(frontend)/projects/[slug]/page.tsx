import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getPayloadClient, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { LeadForm } from '@/components/site/LeadForm'
import { Calculator } from '@/components/site/Calculator'
import { ProjectCard } from '@/components/site/ProjectCard'
import { IcDownload, IcPin, IcWhatsApp } from '@/components/site/Icons'
import { bedsLabel, featureLabel, formatPrice, mediaUrl, sizeLabel, statusLabel, typeLabel, waLink, formatNumber } from '@/lib/format'

export const revalidate = 60
type Params = Promise<{ slug: string }>

async function getProject(slug: string) {
  const payload = await getPayloadClient()
  const r = await payload.find({ collection: 'projects', overrideAccess: false, where: { slug: { equals: decodeURIComponent(slug) } }, limit: 1, depth: 2, locale: 'ar' })
  return r.docs[0]
}

export async function generateStaticParams() {
  const payload = await getPayloadClient()
  const r = await payload.find({ collection: 'projects', overrideAccess: false, limit: 1000, depth: 0, select: { slug: true } })
  return r.docs.map((d) => ({ slug: d.slug || '' }))
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getProject((await params).slug)
  if (!p) return {}
  const area = typeof p.area === 'object' ? p.area?.name : ''
  const title = p.seo?.metaTitle || `${p.title}${area ? ` في ${area}` : ''}`
  const description = p.seo?.metaDescription || p.summary || `تفاصيل مشروع ${p.title}: الأسعار، خطة السداد، المساقط والموقع.`
  const img = mediaUrl(p.seo?.ogImage || p.heroImage, 'hero')
  return { title, description, alternates: { canonical: `/projects/${p.slug}` }, openGraph: { title, description, images: img ? [img] : [] } }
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
  const p = await getProject((await params).slug)
  if (!p) notFound()
  const s = await getSettings()
  const payload = await getPayloadClient()
  const dev = typeof p.developer === 'object' ? p.developer : null
  const area = typeof p.area === 'object' ? p.area : null
  const imgs = [p.heroImage, ...(p.gallery ?? []).map((g) => g.image)].map((m) => mediaUrl(m, 'hero')).filter(Boolean)
  const brochure = typeof p.brochure === 'object' && p.brochure?.url ? p.brochure.url : undefined
  const video = embed(p.videoUrl)
  const plan = p.paymentPlan ?? []
  const planTotal = plan.reduce((a, b) => a + (b.percent || 0), 0)
  const shades = ['#FFFFFF', 'rgba(255,255,255,.62)', 'rgba(255,255,255,.34)', '#D9D9D9', '#878787', '#565656']
  const similar = await payload.find({
    collection: 'projects', overrideAccess: false, limit: 3, depth: 1, locale: 'ar',
    where: { and: [{ id: { not_equals: p.id } }, ...(area ? [{ area: { equals: area.id } }] : [{ status: { equals: p.status } }])] },
  })
  const wa = waLink(s.whatsapp, `مرحباً، أرغب في معرفة تفاصيل مشروع ${p.title}`)
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'Product', name: p.title, description: p.summary, image: imgs.slice(0, 5),
    brand: dev ? { '@type': 'Organization', name: dev.name } : undefined,
    offers: p.startingPrice ? { '@type': 'Offer', priceCurrency: 'AED', price: p.startingPrice, availability: 'https://schema.org/InStock' } : undefined,
  }
  const tabs = [
    ['overview', 'نظرة عامة'], plan.length && ['payment', 'خطة السداد'], p.units?.length && ['units', 'الوحدات'],
    p.floorPlans?.length && ['plans', 'المساقط'], p.amenities?.length && ['amenities', 'المرافق'], (p.mapEmbedUrl || p.nearby?.length) && ['location', 'الموقع'],
  ].filter(Boolean) as [string, string][]

  return (
    <Shell>
      <div className="container">
        <div className="crumbs"><Link href="/">الرئيسية</Link> › <Link href="/projects">المشاريع</Link>{area && <> › <Link href={`/areas/${area.slug}`}>{area.name}</Link></>} › {p.title}</div>
        <div className="p-head">
          <div>
            <h1>{p.title}</h1>
            <div className="p-sub">
              {dev && <>بواسطة <Link href={`/developers/${dev.slug}`}><b>{dev.name}</b></Link></>}
              {area && <> · <IcPin style={{ width: 15, height: 15, verticalAlign: -2 }} /> {area.name}</>}
            </div>
            <div className="tags">
              <span className="tag gold">{statusLabel(p.status)}</span>
              {(p.propertyTypes ?? []).map((t) => <span key={t} className="tag">{typeLabel(t)}</span>)}
              {p.handover && <span className="tag">التسليم {p.handover}</span>}
              {(p.features ?? []).map((f) => <span key={f} className="tag">{featureLabel(f)}</span>)}
            </div>
          </div>
          <a href={wa} target="_blank" rel="noopener" className="btn btn-wa"><IcWhatsApp /> استفسر عبر واتساب</a>
        </div>
        <div className="gallery">
          {imgs.slice(0, 5).map((src, i) => (
            <a key={i} href={src} target="_blank" rel="noopener"><img src={src} alt={`${p.title} - صورة ${i + 1}`} loading={i ? 'lazy' : 'eager'} /></a>
          ))}
        </div>

        <div className="p-body" style={imgs[0] ? ({ '--p-img': `url(${imgs[0]})` } as React.CSSProperties) : undefined}>
          <div>
            <div className="facts">
              <div><small>{p.startingPrice ? 'السعر يبدأ من' : 'السعر'}</small><b>{p.startingPrice ? formatPrice(p.startingPrice) : 'عند الطلب'}</b></div>
              {bedsLabel(p.bedroomsMin, p.bedroomsMax) && <div><small>غرف النوم</small><b>{bedsLabel(p.bedroomsMin, p.bedroomsMax)}</b></div>}
              {sizeLabel(p.sizeFrom, p.sizeTo) && <div><small>المساحة</small><b>{sizeLabel(p.sizeFrom, p.sizeTo)}</b></div>}
              {(p.handover || p.status === 'ready') && <div><small>التسليم</small><b>{p.handover || 'جاهز'}</b></div>}
            </div>
            <nav className="p-tabs">{tabs.map(([id, l]) => <a key={id} href={`#${id}`}>{l}</a>)}</nav>

            <section id="overview" className="p-sec">
              <div className="kicker">Overview</div>
              <h2>عن المشروع</h2>
              <div className="prose">{p.description ? <RichText data={p.description} /> : <p>{p.summary}</p>}</div>
              {!!p.highlights?.length && (
                <div className="highlights">{p.highlights.map((h) => <div key={h.id}><b>{h.title}</b>{h.text}</div>)}</div>
              )}
            </section>

            {video && <section className="p-sec"><h2>فيديو المشروع</h2><div className="video"><iframe src={video} title={p.title} allowFullScreen loading="lazy" /></div></section>}

            {!!plan.length && (
              <section id="payment" className="p-sec">
                <div className="plan">
                  <div className="kicker" style={{ color: 'var(--gold)' }}>Payment Plan</div>
                  <h2 style={{ margin: 0 }}>خطة السداد</h2>
                  <div className="plan-bar">{plan.map((st, i) => <i key={st.id} style={{ width: `${(st.percent / (planTotal || 100)) * 100}%`, background: shades[i % shades.length] }} />)}</div>
                  <div className="plan-steps">{plan.map((st) => <div key={st.id}><b className="ltr">{st.percent}%</b>{st.label}</div>)}</div>
                  <p className="plan-note">حسب خطة السداد الرسمية المعلنة من المطوّر، وقد تتغير دون إشعار مسبق.</p>
                </div>
              </section>
            )}

            {!!p.units?.length && (
              <section id="units" className="p-sec">
                <h2>الوحدات المتاحة</h2>
                <div style={{ overflowX: 'auto' }}>
                  <table className="table">
                    <thead><tr><th>النوع</th><th>غرف النوم</th><th>المساحة</th><th>السعر يبدأ من</th><th /></tr></thead>
                    <tbody>
                      {p.units.map((u) => (
                        <tr key={u.id}>
                          <td>{typeLabel(u.type) || '—'}</td>
                          <td>{u.bedrooms === 0 ? 'استوديو' : u.bedrooms ?? '—'}</td>
                          <td>{u.size ? `${formatNumber(u.size)} قدم²` : '—'}</td>
                          <td>{formatPrice(u.price)}</td>
                          <td><a className="more" href={waLink(s.whatsapp, `مرحباً، أرغب في تفاصيل وحدة ${typeLabel(u.type)} ${u.bedrooms ?? ''} غرف في مشروع ${p.title}`)} target="_blank" rel="noopener">اطلب التفاصيل ←</a></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {!!p.floorPlans?.length && (
              <section id="plans" className="p-sec">
                <h2>المساقط</h2>
                <div className="plans">{p.floorPlans.map((f) => <figure key={f.id}><img src={mediaUrl(f.image, 'card')} alt={f.label || 'مسقط'} loading="lazy" />{f.label && <figcaption>{f.label}</figcaption>}</figure>)}</div>
              </section>
            )}

            {!!p.amenities?.length && (
              <section id="amenities" className="p-sec">
                <h2>المرافق والخدمات</h2>
                <div className="amen">{p.amenities.map((a) => <span key={a.id} className="tag">{a.name}</span>)}</div>
              </section>
            )}

            {(p.mapEmbedUrl || !!p.nearby?.length) && (
              <section id="location" className="p-sec">
                <h2>الموقع</h2>
                {p.address && <p className="muted" style={{ marginBottom: 12 }}>{p.address}</p>}
                {p.mapEmbedUrl && <div className="map"><iframe src={p.mapEmbedUrl} title={`موقع ${p.title}`} loading="lazy" /></div>}
                {!!p.nearby?.length && <div className="amen" style={{ marginTop: 14 }}>{p.nearby.map((n) => <span key={n.id} className="tag">{n.place}{n.minutes ? ` · ${n.minutes} دقيقة` : ''}</span>)}</div>}
              </section>
            )}
          </div>

          <aside className="side">
            <div className="box">
              <small className="muted">{p.startingPrice ? 'السعر يبدأ من' : 'السعر'}</small>
              <div className="price">{p.startingPrice ? formatPrice(p.startingPrice) : 'عند الطلب'}</div>
              {plan.length > 0 && <small className="muted">خطة سداد <span className="ltr">{plan.map((x) => x.percent).join('/')}</span></small>}
              <hr />
              <b style={{ display: 'block', marginBottom: 12 }}>احجز معاينة أو اطلب عرض سعر</b>
              <LeadForm variant="viewing" projectId={p.id} />
              <a href={wa} target="_blank" rel="noopener" className="btn btn-wa btn-block" style={{ marginTop: 10 }}><IcWhatsApp /> تواصل عبر واتساب</a>
            </div>
            {brochure && (
              <div className="dl">
                <b style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}><IcDownload /> البروشور وخطة السداد (PDF)</b>
                <p className="muted" style={{ fontSize: 13, marginBottom: 12 }}>اكتب رقمك ليصلك الملف فوراً، ونرسل لك نسخة على واتساب.</p>
                <LeadForm variant="brochure" projectId={p.id} brochureUrl={brochure} />
              </div>
            )}
            <Calculator price={p.startingPrice} />
          </aside>
        </div>

        {similar.docs.length > 0 && (
          <section style={{ paddingBottom: 80 }}>
            <div className="section-head"><h2 className="h2">مشاريع مشابهة</h2></div>
            <div className="grid">{similar.docs.map((x) => <ProjectCard key={x.id} p={x} whatsapp={s.whatsapp} phone={s.phone} />)}</div>
          </section>
        )}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </Shell>
  )
}
