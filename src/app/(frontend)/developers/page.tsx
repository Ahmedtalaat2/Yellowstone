import type { Metadata } from 'next'
import Link from 'next/link'
import { getPayloadClient } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { mediaUrl } from '@/lib/format'

export const metadata: Metadata = { title: 'المطوّرون العقاريون في دبي والإمارات', description: 'مشاريع كبار المطوّرين العقاريين في الإمارات في مكان واحد.', alternates: { canonical: '/developers' } }
export const revalidate = 60

export default async function Devs() {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'developers', limit: 100, sort: 'name', depth: 1, locale: 'ar' })
  return (
    <Shell>
      <div className="page-head"><div className="container"><div className="kicker" style={{ color: 'var(--gold)' }}>Developers</div><h1>المطوّرون العقاريون</h1><p>تصفّح مشاريع كل مطوّر في مكان واحد.</p></div></div>
      <div className="container" style={{ padding: '40px 0 90px' }}>
        {res.docs.length ? (
          <div className="grid">{res.docs.map((d) => (
            <Link key={d.id} href={`/developers/${d.slug}`} className="card" style={{ padding: 28, alignItems: 'center', textAlign: 'center', gap: 14 }}>
              <div style={{ height: 70, display: 'grid', placeItems: 'center' }}>{mediaUrl(d.logo) ? <img src={mediaUrl(d.logo)} alt={d.name} style={{ maxHeight: 70, maxWidth: 180, objectFit: 'contain' }} /> : <span className="latin" style={{ fontSize: 40, color: 'var(--gold)' }}>{d.name.slice(0, 1)}</span>}</div>
              <b style={{ fontSize: 18 }}>{d.name}</b><span className="more">عرض المشاريع ←</span>
            </Link>
          ))}</div>
        ) : <div className="empty">لم تتم إضافة مطوّرين بعد.</div>}
      </div>
    </Shell>
  )
}
