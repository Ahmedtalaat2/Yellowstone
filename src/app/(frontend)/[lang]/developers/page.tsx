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
  return { title: d.metaTitle, description: d.metaDesc, alternates: { canonical: lp(lang, '/developers'), languages: { ar: '/developers', en: '/en/developers' } } }
}
export const revalidate = 60

export default async function Devs({ params }: { params: LP }) {
  const lang = asLang((await params).lang)
  const x = t(lang).devs
  const en = lang === 'en'
  const payload = await getPayloadClient()
  const [res, projects] = await Promise.all([
    payload.find({ collection: 'developers', limit: 200, sort: 'name', depth: 1, locale: lang }),
    payload.find({ collection: 'projects', limit: 2000, depth: 0, pagination: false, overrideAccess: false, select: { developer: true, status: true } }),
  ])
  // projects per developer and stage, counted once for the whole list
  const count = new Map<number, Record<string, number>>()
  for (const p of projects.docs as unknown as { developer?: number | { id: number } | null; status?: string | null }[]) {
    const id = typeof p.developer === 'object' ? p.developer?.id : p.developer
    if (!id) continue
    const c = count.get(id) || {}
    c[p.status || ''] = (c[p.status || ''] || 0) + 1
    count.set(id, c)
  }
  const L = { ready: en ? 'Delivered' : 'مسلّمة', offplan: en ? 'Building' : 'تحت الإنشاء', upcoming: en ? 'Planned' : 'تحت التخطيط', since: en ? 'Since' : 'منذ' }
  return (
    <Shell lang={lang}>
      <div className="page-title dir-head"><div className="container"><h1>{x.title}</h1><p>{x.sub}</p></div></div>
      <div className="container dir-body">
        {res.docs.length ? (
          <div className="dev-grid">{res.docs.map((d) => {
            const c = count.get(d.id) || {}
            const logo = mediaUrl(d.logo)
            return (
              <Link key={d.id} href={lp(lang, `/developers/${d.slug}`)} className="dev-card">
                <div className="dev-card-top">
                  <div className="dev-card-logo">{logo ? <img src={logo} alt="" loading="lazy" /> : <span>{d.name.slice(0, 1)}</span>}</div>
                  <div className="dev-card-name"><b>{d.name}</b>{d.foundedYear ? <small>{L.since} <span dir="ltr">{d.foundedYear}</span></small> : null}</div>
                </div>
                {d.shortDescription && <p className="dev-card-desc">{d.shortDescription}</p>}
                <ul className="dev-card-stats">
                  {(['ready', 'offplan', 'upcoming'] as const).map((k) => <li key={k}><b>{c[k] || 0}</b><small>{L[k]}</small></li>)}
                </ul>
                <span className="dev-card-go">{x.view}</span>
              </Link>
            )
          })}</div>
        ) : <div className="empty">{x.empty}</div>}
      </div>
    </Shell>
  )
}
