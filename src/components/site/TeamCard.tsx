import { spokenLanguages } from '@/collections/Brokers'
import { mediaUrl } from '@/lib/format'
import { t, type Lang } from '@/lib/i18n'
import type { Broker, Media } from '@/payload-types'

/** The photo cut for people; older uploads have no such copy, so the uncropped one stands in. */
export const portrait = (m: Broker['photo']) => {
  const p = m && typeof m === 'object' ? (m as Media) : null
  return p ? p.sizes?.portrait?.url || mediaUrl(p, 'hero') || p.url || '' : ''
}

/** One person: photo, name, job, a short word about them and the languages they speak. */
export function TeamCard({ m, lang }: { m: Broker; lang: Lang }) {
  const img = portrait(m.photo)
  const spoken = (m.languages || []).map((v) => spokenLanguages.find((l) => l.value === v)?.label[lang]).filter(Boolean)
  return (
    <article className="tm">
      <div className="tm-photo">{img ? <img src={img} alt={m.name} loading="lazy" /> : <span aria-hidden="true">{m.name.trim().charAt(0)}</span>}</div>
      <div className="tm-in">
        <h3>{m.name}</h3>
        {m.role && <p className="tm-role">{m.role}</p>}
        {m.bio && <p className="tm-bio">{m.bio}</p>}
        {spoken.length > 0 && <ul className="tm-langs" aria-label={t(lang).about.speaks}>{spoken.map((l) => <li key={l}>{l}</li>)}</ul>}
        {m.brn && <small className="tm-brn"><bdi dir="ltr">BRN {m.brn}</bdi></small>}
      </div>
    </article>
  )
}
