import type { Metadata } from 'next'
import Link from 'next/link'
import { getPayloadClient } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { mediaUrl } from '@/lib/format'
import { asLang, lp, t } from '@/lib/i18n'

type LP = Promise<{ lang: string }>


export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const a = t(lang).areas
  return { title: a.metaTitle, description: a.metaDesc, alternates: { canonical: lp(lang, '/areas') } }
}
export const revalidate = 60

export default async function Areas({ params }: { params: LP }) {
  const lang = asLang((await params).lang)
  const x = t(lang).areas
  const payload = await getPayloadClient()
  const res = await payload.find({ collection: 'areas', limit: 100, sort: 'name', depth: 1, locale: lang })
  return (
    <Shell lang={lang}>
      <div className="page-head"><div className="container"><div className="kicker" style={{ color: 'var(--gold)' }}>Area Guides</div><h1>{x.title}</h1><p>{x.sub}</p></div></div>
      <div className="container" style={{ padding: '40px 0 90px' }}>
        {res.docs.length ? (
          <div className="grid">{res.docs.map((a) => (
            <Link key={a.id} href={lp(lang, `/areas/${a.slug}`)} className="area" style={{ height: 240 }}>
              {mediaUrl(a.image, 'card') && <img src={mediaUrl(a.image, 'card')} alt={a.name} loading="lazy" />}
              <div><b>{a.name}</b>{t(lang).home.discover}</div>
            </Link>
          ))}</div>
        ) : <div className="empty">{x.empty}</div>}
      </div>
    </Shell>
  )
}
