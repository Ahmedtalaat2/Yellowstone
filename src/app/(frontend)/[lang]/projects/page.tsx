import type { Metadata } from 'next'
import Link from 'next/link'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faSliders } from '@fortawesome/free-solid-svg-icons'
import type { Where } from 'payload'
import { FormSelect } from '@/components/site/FormSelect'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectCard } from '@/components/site/ProjectCard'
import { featureOptions, propertyTypeOptions } from '@/collections/Projects'
import { asLang, lp, t } from '@/lib/i18n'

// reads the visitor's filters/login on each visit (kept explicit so the GitHub build without a database marks it the same)
export const dynamic = 'force-dynamic'

type LP = Promise<{ lang: string }>

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const l = t(lang).list
  return { title: l.metaTitle, description: l.metaDesc, alternates: { canonical: lp(lang, '/projects') } }
}

type SP = Promise<Record<string, string | undefined>>
const PER = 12

export default async function ProjectsPage({ searchParams, params }: { searchParams: SP; params: LP }) {
  const lang = asLang((await params).lang)
  const l = t(lang).list
  const sp = await searchParams
  const s = await getSettings(lang)

  const and: Where[] = []
  if (sp.q) {
    const q = sp.q.trim()
    and.push({ or: [{ title: { like: q } }, { summary: { like: q } }, { 'area.name': { like: q } }, { 'developer.name': { like: q } }] })
  }
  if (sp.status) and.push({ status: { equals: sp.status } })
  if (sp.type) and.push({ propertyTypes: { in: [sp.type] } })
  if (sp.feature) and.push({ features: { in: [sp.feature] } })
  if (sp.area) and.push({ 'area.slug': { equals: sp.area } })
  if (sp.developer) and.push({ 'developer.slug': { equals: sp.developer } })
  if (sp.max) and.push({ startingPrice: { less_than_equal: Number(sp.max) } })
  if (sp.min) and.push({ startingPrice: { greater_than_equal: Number(sp.min) } })
  if (sp.beds) {
    const b = Number(sp.beds)
    and.push(b >= 5 ? { bedroomsMax: { greater_than_equal: 5 } } : { and: [{ bedroomsMin: { less_than_equal: b } }, { bedroomsMax: { greater_than_equal: b } }] })
  }
  const sort = sp.sort === 'price-asc' ? 'startingPrice' : sp.sort === 'price-desc' ? '-startingPrice' : ['-featured', 'sortOrder', '-createdAt']
  const page = Math.max(1, Number(sp.page) || 1)

  const [res, areas, devs] = await Promise.all([
    cachedFind({ collection: 'projects', overrideAccess: false, where: and.length ? { and } : undefined, sort, limit: PER, page, depth: 1, locale: lang }),
    cachedFind({ collection: 'areas', limit: 100, sort: 'name', locale: lang, depth: 0 }),
    cachedFind({ collection: 'developers', limit: 100, sort: 'name', locale: lang, depth: 0 }),
  ])

  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...extra }).filter(([, v]) => v) as [string, string][])
    return lp(lang, `/projects?${p}`)
  }

  return (
    <Shell lang={lang}>
      <h1 className="sr-only">{l.metaTitle}</h1>
      <div className="container listing">
        <div className="filters-wrap">
        <input type="checkbox" id="ft" className="ft-toggle" hidden />
        <label htmlFor="ft" className="ft-btn"><FontAwesomeIcon icon={faSliders} /> {l.filter}</label>
        <form className="filters" action={lp(lang, '/projects')} method="get">
          <h3>{l.filter}</h3>
          <div className="field"><label htmlFor="fq">{l.search}</label><input id="fq" name="q" defaultValue={sp.q} placeholder={l.searchPh} /></div>
          <div className="field"><label htmlFor="fs">{l.status}</label>
            <FormSelect id="fs" name="status" label={l.status} defaultValue={sp.status || ''} options={[{ v: '', l: t(lang).search.all }, { v: 'offplan', l: t(lang).search.offplan }, { v: 'ready', l: t(lang).nav.ready }, { v: 'rent', l: t(lang).search.rent }]} />
          </div>
          <div className="field"><label htmlFor="fty">{l.type}</label>
            <FormSelect id="fty" name="type" label={l.type} defaultValue={sp.type || ''} options={[{ v: '', l: t(lang).search.all }, ...propertyTypeOptions.map((o) => ({ v: o.value, l: o.label[lang] }))]} />
          </div>
          <div className="field"><label htmlFor="fa">{l.area}</label>
            <FormSelect id="fa" name="area" label={l.area} defaultValue={sp.area || ''} options={[{ v: '', l: l.allAreas }, ...areas.docs.map((a) => ({ v: a.slug || '', l: a.name }))]} />
          </div>
          <div className="field"><label htmlFor="fd">{l.developer}</label>
            <FormSelect id="fd" name="developer" label={l.developer} defaultValue={sp.developer || ''} options={[{ v: '', l: l.allDevs }, ...devs.docs.map((d) => ({ v: d.slug || '', l: d.name }))]} />
          </div>
          <div className="field"><label htmlFor="fb">{l.beds}</label>
            <FormSelect id="fb" name="beds" label={l.beds} defaultValue={sp.beds || ''} options={[{ v: '', l: l.anyBeds }, { v: '0', l: t(lang).search.studio }, ...['1', '2', '3', '4'].map((n) => ({ v: n, l: n })), { v: '5', l: '+5' }]} />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div className="field"><label htmlFor="fmin">{l.min}</label><input id="fmin" name="min" type="number" defaultValue={sp.min} /></div>
            <div className="field"><label htmlFor="fmax">{l.max}</label><input id="fmax" name="max" type="number" defaultValue={sp.max} /></div>
          </div>
          <div className="check-list">
            {featureOptions.map((o) => (
              <label key={o.value}><input type="radio" name="feature" value={o.value} defaultChecked={sp.feature === o.value} /><span className="chip">{o.label[lang]}</span></label>
            ))}
          </div>
          <button className="btn btn-dark btn-block">{l.show}</button>
          <Link href={lp(lang, '/projects')} className="muted" style={{ textAlign: 'center', fontSize: 14 }}>{l.clear}</Link>
        </form>
        </div>
        <div>
          <div className="list-top">
            <span className="muted">{l.showing(res.docs.length, res.totalDocs)}</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link className={`chip${!sp.sort ? ' on' : ''}`} href={qs({ sort: '', page: '' })}>{l.newest}</Link>
              <Link className={`chip${sp.sort === 'price-asc' ? ' on' : ''}`} href={qs({ sort: 'price-asc', page: '' })}>{l.low}</Link>
              <Link className={`chip${sp.sort === 'price-desc' ? ' on' : ''}`} href={qs({ sort: 'price-desc', page: '' })}>{l.high}</Link>
            </div>
          </div>
          {res.docs.length ? (
            <div className="grid">{res.docs.map((p) => <ProjectCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
          ) : (
            <div className="empty">
              <p style={{ fontSize: 18, color: '#111', marginBottom: 6 }}>{l.none}</p>
              <p>{l.noneSub}</p>
            </div>
          )}
          {res.totalPages > 1 && (
            <nav className="pager" aria-label={l.pages}>
              {Array.from({ length: res.totalPages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={qs({ page: String(n) })} className={n === page ? 'on' : ''}>{n}</Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </Shell>
  )
}
