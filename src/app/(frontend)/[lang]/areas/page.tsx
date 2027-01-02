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
  return { title: a.metaTitle, description: a.metaDesc, alternates: { canonical: lp(lang, '/areas'), languages: { ar: '/areas', en: '/en/areas' } } }
}
export const revalidate = 60

export default async function Areas({ params }: { params: LP }) {
  const lang = asLang((await params).lang)
  const x = t(lang).areas
  const en = lang === 'en'
  const payload = await getPayloadClient()
  const [res, projects] = await Promise.all([
    payload.find({ collection: 'areas', limit: 200, sort: 'name', depth: 1, locale: lang }),
    payload.find({ collection: 'projects', limit: 2000, depth: 0, pagination: false, overrideAccess: false, select: { area: true, status: true } }),
  ])
  const count = new Map<number, Record<string, number>>()
  for (const p of projects.docs as unknown as { area?: number | { id: number } | null; status?: string | null }[]) {
    const id = typeof p.area === 'object' ? p.area?.id : p.area
    if (!id) continue
    const c = count.get(id) || {}
    c[p.status || ''] = (c[p.status || ''] || 0) + 1
    c.all = (c.all || 0) + 1
    count.set(id, c)
  }
  const L = { all: en ? 'projects' : 'مشروع', ready: en ? 'delivered' : 'مسلّم', offplan: en ? 'building' : 'تحت الإنشاء' }
  return (
    <Shell lang={lang}>
      <div className="page-title dir-head"><div className="container"><h1>{x.title}</h1><p>{x.sub}</p></div></div>
      <div className="container dir-body">
        {res.docs.length ? (
          <div className="area-grid">{res.docs.map((a) => {
            const c = count.get(a.id) || {}
            const img = mediaUrl(a.image, 'card')
            return (
              <Link key={a.id} href={lp(lang, `/areas/${a.slug}`)} className="area-card">
                {img && <img src={img} alt="" loading="lazy" />}
                <div className="area-card-body">
                  <b>{a.name}</b>
                  {a.shortDescription && <p>{a.shortDescription}</p>}
                  <ul>
                    <li><b>{c.all || 0}</b> {L.all}</li>
                    {c.ready ? <li><b>{c.ready}</b> {L.ready}</li> : null}
                    {c.offplan ? <li><b>{c.offplan}</b> {L.offplan}</li> : null}
                  </ul>
                </div>
              </Link>
            )
          })}</div>
        ) : <div className="empty">{x.empty}</div>}
      </div>
    </Shell>
  )
}
