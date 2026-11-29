import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'
import { getPayloadClient, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { PropertyCard } from '@/components/site/PropertyCard'
import { asLang, lp, t } from '@/lib/i18n'

export const revalidate = 60
type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const tp = t(lang).prop
  return { title: tp.metaTitle, description: tp.metaDesc, alternates: { canonical: lp(lang, '/properties') } }
}

export default async function PropertiesPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const tp = t(lang).prop
  const sp = await searchParams
  const payload = await getPayloadClient()
  const s = await getSettings(lang)
  const purpose = sp.purpose === 'sale' || sp.purpose === 'rent' ? sp.purpose : ''
  const and: Where[] = []
  if (purpose) and.push({ purpose: { equals: purpose } })
  const res = await payload.find({ collection: 'properties', overrideAccess: false, where: and.length ? { and } : undefined, sort: ['-featured', '-createdAt'], limit: 200, depth: 1, locale: lang })
  const chips: [string, string][] = [['', tp.all], ['sale', tp.sale], ['rent', tp.rent]]

  return (
    <Shell lang={lang}>
      <div className="page-head">
        <div className="container">
          <h1>{tp.title}</h1>
          <p>{tp.sub}</p>
        </div>
      </div>
      <div className="container" style={{ paddingBottom: 80 }}>
        <div className="list-top">
          <span className="muted">{tp.count(res.totalDocs)}</span>
          <div className="pf-chips" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {chips.map(([k, l]) => (
              <Link key={k} data-f={k} className={`chip${purpose === k ? ' on' : ''}`} href={lp(lang, k ? `/properties?purpose=${k}` : '/properties')}>{l}</Link>
            ))}
          </div>
        </div>
        {res.docs.length ? (
          <div className="grid">{res.docs.map((p) => <PropertyCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
        ) : (
          <div className="empty">
            <p style={{ fontSize: 18, color: '#111', marginBottom: 6 }}>{tp.none}</p>
            <p>{tp.noneSub}</p>
          </div>
        )}
      </div>
    </Shell>
  )
}
