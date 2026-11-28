import type { Metadata } from 'next'
import Link from 'next/link'
import { getPayloadClient } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { mediaUrl } from '@/lib/format'
import { asLang, lp, t } from '@/lib/i18n'

type LP = Promise<{ lang: string }>


export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const d = t(lang).devs
  return { title: d.metaTitle, description: d.metaDesc, alternates: { canonical: lp(lang, '/developers') } }
}
export const revalidate = 60

export default async function Devs({ params }: { params: LP }) {
  const lang = asLang((await params).lang)
  const x = t(lang).devs
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'developers', limit: 100, sort: 'name', depth: 1, locale: lang })
  return (
    <Shell lang={lang}>
      <div className="page-head"><div className="container"><div className="kicker" style={{ color: 'var(--gold)' }}>Developers</div><h1>{x.title}</h1><p>{x.sub}</p></div></div>
      <div className="container" style={{ padding: '40px 0 90px' }}>
        {res.docs.length ? (
          <div className="grid">{res.docs.map((d) => (
            <Link key={d.id} href={lp(lang, `/developers/${d.slug}`)} className="card" style={{ padding: 28, alignItems: 'center', textAlign: 'center', gap: 14 }}>
              <div style={{ height: 70, display: 'grid', placeItems: 'center' }}>{mediaUrl(d.logo) ? <img src={mediaUrl(d.logo)} alt={d.name} style={{ maxHeight: 70, maxWidth: 180, objectFit: 'contain' }} /> : <span className="latin" style={{ fontSize: 40, color: 'var(--gold)' }}>{d.name.slice(0, 1)}</span>}</div>
              <b style={{ fontSize: 18 }}>{d.name}</b><span className="more">{x.view}</span>
            </Link>
          ))}</div>
        ) : <div className="empty">{x.empty}</div>}
      </div>
    </Shell>
  )
}
