import type { Metadata } from 'next'
import Link from 'next/link'
import { getPayloadClient } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { mediaUrl } from '@/lib/format'

export const metadata: Metadata = { title: 'أفضل مناطق السكن والاستثمار في دبي والإمارات', description: 'دليل المناطق: تعرّف على أشهر المناطق في دبي والإمارات والمشاريع المتاحة في كل منطقة.', alternates: { canonical: '/areas' } }
export const revalidate = 60

export default async function Areas() {
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'areas', limit: 100, sort: 'name', depth: 1, locale: 'ar' })
  return (
    <Shell>
      <div className="page-head"><div className="container"><div className="kicker" style={{ color: 'var(--gold)' }}>Area Guides</div><h1>المناطق</h1><p>اختر المنطقة لتشاهد المشاريع المتاحة ودليلها الكامل.</p></div></div>
      <div className="container" style={{ padding: '40px 0 90px' }}>
        {res.docs.length ? (
          <div className="grid">{res.docs.map((a) => (
            <Link key={a.id} href={`/areas/${a.slug}`} className="area" style={{ height: 240 }}>
              {mediaUrl(a.image, 'card') && <img src={mediaUrl(a.image, 'card')} alt={a.name} loading="lazy" />}
              <div><b>{a.name}</b>اكتشف المشاريع</div>
            </Link>
          ))}</div>
        ) : <div className="empty">لم تتم إضافة مناطق بعد.</div>}
      </div>
    </Shell>
  )
}
