import { EagerImg } from './EagerImg'
import Link from 'next/link'
import type { Property } from '@/payload-types'
import { formatNumber, formatPrice, mediaUrl, typeLabel, waLink } from '@/lib/format'
import { IcArea, IcBed, IcPhone, IcPin, IcWhatsApp } from './Icons'
import { lp, t, type Lang } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { WaButton } from '../platform/WaButton'
import { CompareButton } from '../platform/CompareButton'
import { MemberHeart } from '../platform/MemberHeart'

export function PropertyCard({ p, whatsapp, phone, lang = 'ar', first }: { p: Property; whatsapp?: string | null; phone?: string | null; lang?: Lang; first?: boolean }) {
  const tp = t(lang).prop
  const u = t(lang).units
  const c = t(lang).card
  const href = lp(lang, `/properties/${p.slug}`)
  const area = typeof p.area === 'object' ? p.area : null
  const img = mediaUrl(p.heroImage, 'card')
  const beds = p.bedrooms === 0 ? u.studio : p.bedrooms ? `${p.bedrooms} ${tp.beds}` : ''
  const taken = p.availability && p.availability !== 'available'
  return (
    <article className={`card${taken ? ' is-taken' : ''}`} data-purpose={p.purpose || ''}>
      <Link href={href} className="card-media">
        {img && (first ? <EagerImg src={img} alt={p.title} /> : <img src={img} alt={p.title} loading="lazy" decoding="async" />)}
        <span className={`badge${p.purpose === 'sale' ? ' gold' : ''}`}>{p.purpose === 'rent' ? tp.rent : tp.sale}</span>
        <MemberHeart id={p.id} title={p.title} className="on-card" />
        {taken && <span className="badge count">{tp.avail[p.availability as string]}</span>}
        {p.purpose === 'sale' && (p.price || 0) >= 2_000_000 && <span className="badge pf-gold-badge">★ {tp2(lang).unit.golden}</span>}
      </Link>
      <div className="card-body">
        <div className="card-dev">{typeLabel(p.type, lang)}{p.completion === 'offplan' ? ` · ${tp.offplan}` : ''}</div>
        <h3><Link href={href}>{p.title}</Link></h3>
        {area && <div className="card-loc"><IcPin style={{ width: 15, height: 15 }} /> {area.name}</div>}
        <div className="card-meta">
          {beds && <span><IcBed style={{ width: 15, height: 15 }} />{beds}</span>}
          {p.size ? <span><IcArea style={{ width: 15, height: 15 }} />{formatNumber(p.size)} {u.sqft}</span> : null}
        </div>
        <div className="card-foot">
          <div className="card-price">
            <small>{p.purpose === 'rent' ? tp.yearly : c.price}</small>
            <b>{p.price ? formatPrice(p.price, lang) : c.onRequest}</b>
          </div>
          <div className="card-acts">
            <CompareButton id={p.id} className="sm" />
            <WaButton className="sq btn-wa" href={waLink(whatsapp, tp2(lang).wa.unit(p.title, p.refNo))} kind="property" id={p.id} label={c.whatsapp}><IcWhatsApp /></WaButton>
            {phone && <a className="sq btn-dark" href={`tel:${phone.replace(/\s/g, '')}`} aria-label={c.call}><IcPhone /></a>}
          </div>
        </div>
      </div>
    </article>
  )
}
