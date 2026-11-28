import Link from 'next/link'
import type { Project } from '@/payload-types'
import { bedsLabel, formatPrice, mediaUrl, statusLabel, typeLabel, waLink } from '@/lib/format'
import { IcArrow, IcBed, IcImages, IcKey, IcHome, IcPhone, IcPin, IcWhatsApp } from './Icons'

export function ProjectCard({ p, whatsapp, phone, variant }: { p: Project; whatsapp?: string | null; phone?: string | null; variant?: 'overlay' }) {
  const dev = typeof p.developer === 'object' ? p.developer : null
  const area = typeof p.area === 'object' ? p.area : null
  const img = mediaUrl(p.heroImage, 'card')
  const count = (p.gallery?.length ?? 0) + 1
  const types = (p.propertyTypes ?? []).map(typeLabel).filter(Boolean).join(' · ')
  const beds = bedsLabel(p.bedroomsMin, p.bedroomsMax)
  if (variant === 'overlay') {
    const bigImg = mediaUrl(p.heroImage, 'hero') || img
    return (
      <article className="ocard">
        {bigImg && <img className="ocard-img" src={bigImg} alt={p.title} loading="lazy" />}
        <div className="ocard-shade" />
        <div className="ocard-top">
          <div className="ocard-pills">
            <span className="pill solid">{statusLabel(p.status)}</span>
            <span className="pill line">مميز</span>
          </div>
          <span className="ocard-go" aria-hidden="true"><IcArrow style={{ transform: 'rotate(45deg)' }} /></span>
        </div>
        <div className="ocard-body">
          <h3><Link href={`/projects/${p.slug}`} className="ocard-link">{p.title}</Link></h3>
          <div className="ocard-row">
            {area && <div className="ocard-loc"><IcPin style={{ width: 15, height: 15 }} /> {area.name}{dev ? ` · ${dev.name}` : ''}</div>}
            <div className="ocard-price">{p.startingPrice ? <>يبدأ من {formatPrice(p.startingPrice)}</> : 'السعر عند الطلب'}</div>
          </div>
          <div className="ocard-meta">
            {types && <span><IcHome style={{ width: 15, height: 15 }} />{types}</span>}
            {beds && <span><IcBed style={{ width: 15, height: 15 }} />{beds}</span>}
            {p.handover && <span><IcKey style={{ width: 15, height: 15 }} />التسليم {p.handover}</span>}
            <span><IcImages style={{ width: 15, height: 15 }} />{count} صور</span>
          </div>
        </div>
      </article>
    )
  }
  return (
    <article className="card">
      <Link href={`/projects/${p.slug}`} className="card-media">
        {img && <img src={img} alt={p.title} loading="lazy" />}
        <span className={`badge${p.status === 'offplan' ? ' gold' : ''}`}>{statusLabel(p.status)}</span>
        <span className="badge count"><IcImages style={{ width: 13, height: 13, verticalAlign: -2 }} /> {count}</span>
      </Link>
      <div className="card-body">
        {dev && <div className="card-dev">{dev.name}</div>}
        <h3><Link href={`/projects/${p.slug}`}>{p.title}</Link></h3>
        {area && <div className="card-loc"><IcPin style={{ width: 15, height: 15 }} /> {area.name}</div>}
        <div className="card-meta">
          {types && <span><IcHome style={{ width: 15, height: 15 }} />{types}</span>}
          {beds && <span><IcBed style={{ width: 15, height: 15 }} />{beds}</span>}
          {p.handover && <span><IcKey style={{ width: 15, height: 15 }} />التسليم {p.handover}</span>}
        </div>
        <div className="card-foot">
          <div className="card-price">
            <small>{p.startingPrice ? 'يبدأ من' : 'السعر'}</small>
            <b>{p.startingPrice ? formatPrice(p.startingPrice) : 'عند الطلب'}</b>
          </div>
          <div className="card-acts">
            <a className="sq btn-wa" href={waLink(whatsapp, `مرحباً، أرغب في معرفة تفاصيل مشروع ${p.title}`)} target="_blank" rel="noopener" aria-label="واتساب"><IcWhatsApp /></a>
            {phone && <a className="sq btn-dark" href={`tel:${phone.replace(/\s/g, '')}`} aria-label="اتصال"><IcPhone /></a>}
          </div>
        </div>
      </div>
    </article>
  )
}
