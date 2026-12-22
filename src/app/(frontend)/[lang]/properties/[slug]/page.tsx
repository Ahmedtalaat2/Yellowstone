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
import { dateAr, formatNumber, formatPrice, mediaSrcSet, mediaUrl, typeLabel, waLink } from '@/lib/format'
import { tp2 } from '@/lib/i18n-platform'
import { MapEmbed } from '@/components/platform/MapEmbed'
import { WaButton } from '@/components/platform/WaButton'
import { CompareButton } from '@/components/platform/CompareButton'
import { MemberHeart } from '@/components/platform/MemberHeart'
import { RecordRecent } from '@/components/platform/Recent'
import type { Where } from 'payload'
import { RoiCalc } from '@/components/platform/RoiCalc'
import { boardRows, loadStats } from '@/lib/market'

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
  const gal = [p.heroImage, ...(p.gallery ?? []).map((g) => g.image)].filter((m) => mediaUrl(m, 'hero'))
  const imgs = gal.map((m) => mediaUrl(m, 'hero'))
  const video = embed(p.videoUrl)
  const x = tp2(lang).unit
  const wa = waLink(s.whatsapp, tp2(lang).wa.unit(p.title, p.refNo))
  const beds = p.bedrooms === 0 ? u.studio : p.bedrooms ? String(p.bedrooms) : ''
  const price = p.price ? formatPrice(p.price, lang) : c.onRequest
  const taken = p.availability && p.availability !== 'available'
  const golden = p.purpose === 'sale' && (p.price || 0) >= 2_000_000
  const dld = p.purpose === 'sale' && p.price ? Math.round(p.price * 0.04) : 0
  const areaId = area?.id
  const base: Where[] = [{ id: { not_equals: p.id } }, { availability: { equals: 'available' } }, { purpose: { equals: p.purpose } }]
  // similar = same area + same type; then fill from the same area; then anything like it
  const similar = await payload.find({ collection: 'properties', overrideAccess: false, limit: 3, depth: 1, locale: lang, sort: '-createdAt', where: { and: [...base, { type: { equals: p.type } }, ...(areaId ? [{ area: { equals: areaId } }] : [])] } })
  const sameArea = areaId ? await payload.find({ collection: 'properties', overrideAccess: false, limit: 3, depth: 1, locale: lang, sort: '-createdAt', where: { and: [...base, { area: { equals: areaId } }, { id: { not_in: similar.docs.map((d) => d.id) } }] } }) : { docs: [] }
  const others = similar.docs.length ? similar : await payload.find({ collection: 'properties', overrideAccess: false, limit: 3, depth: 1, locale: lang, where: { and: base }, sort: '-createdAt' })
  const isRent = p.purpose === 'rent'
  // payment plan + handover come from the unit's project
  const plan = (project?.paymentPlan ?? []).filter((m) => m.percent)
  const handover = project?.handover || null
  // rental return: rent suggested from the area's official gross yield, costs = service charge
  let areaYield: number | null = null
  if (!isRent && p.price && areaId) {
    try { areaYield = boardRows(await loadStats({ area: { equals: areaId } }), 'sale').find((r) => r.areaId === areaId)?.yieldPct ?? null } catch {}
  }
  const rentGuess = p.price ? Math.round((p.price * (areaYield || 6)) / 100 / 1000) * 1000 : 0
  const costGuess = p.serviceCharge && p.size ? Math.round(p.serviceCharge * p.size) : p.price ? Math.round(p.price * 0.01) : 0
  const ar = lang !== 'en'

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
              {golden && <span className="tag pf-gold" title={x.goldenHelp}>★ {x.golden}</span>}
            </div>
          </div>
          <div className="pf-head-acts">
            <MemberHeart id={p.id} title={p.title} />
            <CompareButton id={p.id} />
            <RecordRecent item={{ kind: 'property', slug: p.slug || '', title: p.title, img: mediaUrl(p.heroImage, 'card'), price: p.price ?? null, purpose: p.purpose || 'sale' }} />
            <WaButton href={wa} kind="property" id={p.id} className="btn btn-wa"><IcWhatsApp /> {tp.ask}</WaButton>
          </div>
        </div>
        {taken && (
          <div className="pf-sold" role="status"><b>{p.availability === 'rented' ? x.rented : x.sold}</b> {x.soldSub}</div>
        )}
        {imgs.length > 0 && (
          <div className="gallery">
            {imgs.slice(0, 5).map((src, i) => (
              <a key={i} href={src} target="_blank" rel="noopener"><img src={src} srcSet={mediaSrcSet(gal[i])} sizes={i ? '(max-width: 760px) 50vw, 25vw' : '(max-width: 760px) 100vw, 50vw'} alt={`${p.title} ${i + 1}`} loading={i ? 'lazy' : 'eager'} fetchPriority={i ? undefined : 'high'} decoding={i ? 'async' : undefined} /></a>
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
              {p.serviceCharge ? <div><small>{x.service}</small><b>{p.serviceCharge} {x.perSqft}</b></div> : null}
              {isRent && p.cheques ? <div><small>{x.cheques}</small><b>{p.cheques}</b></div> : null}
              {isRent && p.furnished ? <div><small>{x.furnished}</small><b>✓</b></div> : null}
            </div>

            {(plan.length > 0 || handover) && (
              <section className="p-sec">
                <h2>{ar ? 'خطة الدفع والتسليم' : 'Payment plan & handover'}</h2>
                {handover && <div className="u-hand"><small>{ar ? 'موعد التسليم' : 'Handover'}</small><b>{handover}</b>{project?.completionPercent != null && p.completion === 'offplan' ? <span>{ar ? `الإنجاز ${project.completionPercent}%` : `${project.completionPercent}% built`}</span> : null}</div>}
                {plan.length > 0 && (
                  <>
                    <div className="u-plan-bar" aria-hidden="true">{plan.map((m, i) => <i key={i} style={{ flex: m.percent || 1 }} />)}</div>
                    <ol className="u-plan">
                      {plan.map((m, i) => (
                        <li key={i}><b>{m.percent}%</b><span>{m.label}</span>{p.price ? <em>{formatPrice(Math.round((p.price * (m.percent || 0)) / 100), lang)}</em> : null}</li>
                      ))}
                    </ol>
                  </>
                )}
              </section>
            )}

            <div className="pf-trust">
              {p.permitNumber && <span><small>{x.permit}</small><b dir="ltr">{p.permitNumber}</b><em>{x.permitHelp}</em></span>}
              <span><small>{x.updated}</small><b>{dateAr(p.updatedAt, lang)}</b></span>
            </div>

            {p.category === 'commercial' && (p.zone || p.allowedUse || p.powerKw || p.ceilingHeight || p.loadingBays) ? (
              <section className="p-sec">
                <h2>{x.commercial}</h2>
                <div className="facts">
                  {p.zone && <div><small>{tp2(lang).filters.category}</small><b>{x.zone[p.zone]}</b></div>}
                  {p.allowedUse && <div><small>{x.use}</small><b>{p.allowedUse}</b></div>}
                  {p.powerKw ? <div><small>{x.power}</small><b>{p.powerKw} {x.kw}</b></div> : null}
                  {p.ceilingHeight ? <div><small>{x.ceiling}</small><b>{p.ceilingHeight} {x.m}</b></div> : null}
                  {p.loadingBays ? <div><small>{x.loading}</small><b>{p.loadingBays}</b></div> : null}
                </div>
              </section>
            ) : null}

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

            {!isRent && !!p.price && (
              <section className="p-sec">
                <h2>{ar ? 'احسب العائد' : 'Rental return'}</h2>
                <p className="section-sub" style={{ marginBottom: 14 }}>{areaYield ? (ar ? `الإيجار مقترح على متوسط عائد ${area?.name} (${areaYield}%) من بيانات الدائرة. غيّر الأرقام براحتك.` : `Rent is suggested from the ${area?.name} average yield (${areaYield}%, DLD data). Change any number.`) : (ar ? 'الإيجار مقترح على عائد 6%. غيّر الأرقام براحتك.' : 'Rent is suggested at a 6% yield. Change any number.')}</p>
                <RoiCalc price={p.price} rent={rentGuess} costs={costGuess} lang={lang} />
              </section>
            )}

            {video && <section className="p-sec"><h2>{tp.video}</h2><div className="video"><iframe src={video} title={p.title} allowFullScreen loading="lazy" /></div></section>}

            {(p.address || p.lat != null) && (
              <section className="p-sec">
                <h2>{x.map}</h2>
                {p.address && <p className="muted" style={{ marginBottom: 12 }}><IcPin style={{ width: 15, height: 15, verticalAlign: -2 }} /> {p.address}</p>}
                <MapEmbed lat={p.lat} lng={p.lng} title={p.title} />
              </section>
            )}
          </div>

          <aside className="side">
            <div className="box">
              <small className="muted">{p.purpose === 'rent' ? `${c.price} (${tp.yearly})` : c.price}</small>
              <div className="price">{price}</div>
              {dld > 0 && (
                <dl className="pf-cost">
                  <dt>{x.total}</dt>
                  <dd><span>{x.price}</span><b>{formatPrice(p.price, lang)}</b></dd>
                  <dd><span>{x.dld}</span><b>{formatPrice(dld, lang)}</b></dd>
                  <dd className="sum"><span>{x.totalSum}</span><b>{formatPrice((p.price || 0) + dld, lang)}</b></dd>
                  <dd className="note">{x.totalNote}</dd>
                </dl>
              )}
              <hr />
              <b id="book" style={{ display: 'block', marginBottom: 12 }}>{tp.book}</b>
              <LeadForm variant="viewing" propertyId={p.id} projectId={project?.id} />
              <WaButton href={wa} kind="property" id={p.id} className="btn btn-wa btn-block"><IcWhatsApp /> {t(lang).project.waBtn}</WaButton>
            </div>
          </aside>
        </div>

        {others.docs.length > 0 && (
          <section style={{ paddingBottom: 40 }}>
            <div className="section-head"><div><h2 className="h2">{x.similar}</h2><p className="section-sub">{lang === 'en' ? 'Units close in price and size.' : 'وحدات قريبة في السعر والمساحة.'}</p></div></div>
            <div className="grid">{others.docs.map((o) => <PropertyCard key={o.id} p={o} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
          </section>
        )}
        {sameArea.docs.length > 0 && (
          <section style={{ paddingBottom: 80 }}>
            <div className="section-head"><div><h2 className="h2">{x.sameArea}{area ? ` · ${area.name}` : ''}</h2><p className="section-sub">{lang === 'en' ? 'More options in the same area.' : 'اختيارات تانية في نفس المنطقة.'}</p></div></div>
            <div className="grid">{sameArea.docs.map((o) => <PropertyCard key={o.id} p={o as never} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
          </section>
        )}
      </div>
      <div className="pf-sticky" role="region" aria-label={x.book}>
        <WaButton href={wa} kind="property" id={p.id} className="btn btn-wa"><IcWhatsApp /> {x.wa}</WaButton>
        {s.phone && <a className="btn btn-dark" href={`tel:${s.phone.replace(/\s/g, '')}`}>{x.call}</a>}
        <a className="btn btn-outline" href="#book">{x.book}</a>
      </div>
    </Shell>
  )
}
