import { CardPhotos } from './CardPhotos'
import Link from 'next/link'
import type { Project } from '@/payload-types'
import { tp2 } from '@/lib/i18n-platform'
import { WaButton } from '../platform/WaButton'
import { bedsLabel, formatPrice, mediaSrcSet, cardSrcSet, mediaUrl, statusLabel, typeLabel, waLink } from '@/lib/format'
import { IcBed, IcImages, IcKey, IcHome, IcPhone, IcPin, IcWhatsApp } from './Icons'
import { FavButton } from './FavButton'
import { lp, t, type Lang } from '@/lib/i18n'

export function ProjectCard({ p, whatsapp, phone, variant, lang = 'ar', first }: { p: Project; whatsapp?: string | null; phone?: string | null; variant?: 'overlay'; lang?: Lang; first?: boolean }) {
  const c = t(lang).card
  const href = lp(lang, `/projects/${p.slug}`)
  const dev = typeof p.developer === 'object' ? p.developer : null
  const area = typeof p.area === 'object' ? p.area : null
  const img = mediaUrl(p.heroImage, 'card')
  const photos = [p.heroImage, ...(p.gallery ?? []).map((g) => g.image)].filter((m) => mediaUrl(m, 'card')).slice(0, 6).map((m) => ({ src: mediaUrl(m, 'card'), srcSet: cardSrcSet(m) }))
  const count = (p.gallery?.length ?? 0) + 1
  const types = (p.propertyTypes ?? []).map((x) => typeLabel(x, lang)).filter(Boolean).join(' · ')
  const beds = bedsLabel(p.bedroomsMin, p.bedroomsMax, lang)
  if (variant === 'overlay') {
    // the big size only when it was made; otherwise the 800px card size (the original photo can be several MB)
    const bigImg = (typeof p.heroImage === 'object' && p.heroImage?.sizes?.hero?.url) || img
    return (
      <article className="ocard" data-status={p.status || ''} data-types={(p.propertyTypes ?? []).join(' ')} data-price={p.startingPrice ?? ''} data-bmin={p.bedroomsMin ?? ''} data-bmax={p.bedroomsMax ?? ''} data-q={[p.title, area?.name, dev?.name, area?.slug, dev?.slug].filter(Boolean).join(' ')}>
        {bigImg && <img className="ocard-img" src={bigImg} srcSet={mediaSrcSet(p.heroImage)} sizes="(max-width: 760px) 100vw, (max-width: 960px) 50vw, (max-width: 1100px) 33vw, 25vw" alt={p.title} loading="lazy" decoding="async" />}
        <div className="ocard-shade" />
        <div className="ocard-top">
          <div className="ocard-pills">
            <span className="pill solid">{statusLabel(p.status, lang)}</span>
            <span className="pill line">{c.featured}</span>
          </div>
          <FavButton id={String(p.id)} title={p.title} likes={p.likes} />
        </div>
        <div className="ocard-body">
          <h3><Link href={href} className="ocard-link">{p.title}</Link></h3>
          {area && <div className="ocard-loc"><IcPin style={{ width: 15, height: 15 }} /> {area.name}{dev ? ` · ${dev.name}` : ''}</div>}
          <div className="ocard-meta">
            {types && <span><IcHome style={{ width: 15, height: 15 }} />{types}</span>}
            <span><IcImages style={{ width: 15, height: 15 }} />{c.photos(count)}</span>
            <span className="ocard-price">{p.startingPrice ? <>{c.from} <b>{lang === 'en' ? `AED ${new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 }).format(p.startingPrice)}` : formatPrice(p.startingPrice, lang)}</b></> : c.priceOnRequest}</span>
          </div>
        </div>
      </article>
    )
  }
  return (
    <article data-pin={`p${p.id}`} className="card" data-status={p.status || ''} data-types={(p.propertyTypes ?? []).join(' ')} data-price={p.startingPrice ?? ''} data-bmin={p.bedroomsMin ?? ''} data-bmax={p.bedroomsMax ?? ''} data-q={[p.title, area?.name, dev?.name, area?.slug, dev?.slug].filter(Boolean).join(' ')}>
      <div className="card-media">
        <CardPhotos photos={photos} href={href} title={p.title} first={first} />
        <span className={`badge${p.status === 'offplan' ? ' gold' : ''}`}>{statusLabel(p.status, lang)}</span>
        <span className="badge count"><IcImages style={{ width: 13, height: 13, verticalAlign: -2 }} /> {count}</span>
      </div>
      <div className="card-body">
        {dev && <div className="card-dev">{dev.name}</div>}
        <h3><Link href={href}>{p.title}</Link></h3>
        {area && <div className="card-loc"><IcPin style={{ width: 15, height: 15 }} /> {area.name}</div>}
        <div className="card-meta">
          {types && <span><IcHome style={{ width: 15, height: 15 }} />{types}</span>}
          {beds && <span><IcBed style={{ width: 15, height: 15 }} />{beds}</span>}
          {p.handover && <span><IcKey style={{ width: 15, height: 15 }} />{c.handover} {p.handover}</span>}
        </div>
        <div className="card-foot">
          <div className="card-price">
            <small>{p.startingPrice ? c.from : c.price}</small>
            <b>{p.startingPrice ? formatPrice(p.startingPrice, lang) : c.onRequest}</b>
          </div>
          <div className="card-acts">
            <WaButton className="sq btn-wa" href={waLink(whatsapp, tp2(lang).wa.project(p.title))} kind="project" id={p.id} label={c.whatsapp}><IcWhatsApp /></WaButton>
            {phone && <a className="sq btn-dark" href={`tel:${phone.replace(/\s/g, '')}`} aria-label={c.call}><IcPhone /></a>}
          </div>
        </div>
      </div>
    </article>
  )
}
