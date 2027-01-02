import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import type { Where } from 'payload'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { PropertyCard } from '@/components/site/PropertyCard'
import { asLang, lp, t } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { propertyTypeOptions } from '@/collections/Projects'
import { SaveSearch } from '@/components/platform/SaveSearch'
import { KEYS, clean, whereOf, type Key, type F } from '@/lib/unitFilters'
import { SplitMap } from '@/components/site/SplitMap'
import { unitPins } from '@/lib/pins'
import { CardsSkeleton } from '@/components/site/Skeleton'
import { FormSelect } from '@/components/site/FormSelect'
import { SearchSelect } from '@/components/site/SearchSelect'
import { NO_MATCH } from '@/lib/fold'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faSliders } from '@fortawesome/free-solid-svg-icons'
import type { Lang } from '@/lib/i18n'

// reads the visitor's filters/login on each visit (kept explicit so the GitHub build without a database marks it the same)
export const dynamic = 'force-dynamic'

export const revalidate = 60
type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>

const qs = (f: F, extra: Record<string, string> = {}) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries({ ...f, ...extra })) if (v) p.set(k, v)
  const s = p.toString()
  return s ? `?${s}` : ''
}

export async function generateMetadata({ params, searchParams }: { params: LP; searchParams: SP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const tp = t(lang).prop
  const f = clean(await searchParams)
  // only the main pages are indexed (purpose / type alone); every other filter mix is shareable but not indexed
  const main = Object.keys(f).every((k) => k === 'purpose' || k === 'type')
  return { title: tp.metaTitle, description: tp.metaDesc, alternates: { canonical: lp(lang, `/properties${main ? qs(f) : ''}`), languages: { ar: `/properties${main ? qs(f) : ''}`, en: `/en/properties${main ? qs(f) : ''}` } }, robots: main ? undefined : { index: false, follow: true } }
}

export default async function PropertiesPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const tp = t(lang).prop
  const x = tp2(lang).filters
  const l = t(lang).list
  const sp = await searchParams
  const f = clean(sp)
  const sort = sp.sort === 'low' ? 'price' : sp.sort === 'high' ? '-price' : '-createdAt'
  const [areas, devs] = await Promise.all([
    cachedFind({ collection: 'areas', limit: 200, depth: 0, locale: lang, sort: 'name', select: { name: true } as never }),
    cachedFind({ collection: 'developers', limit: 200, depth: 0, locale: lang, sort: 'name', select: { name: true } as never }), // names for the chips of ?developer= links
  ])
  const names = { areas: areas.docs as never as { id: number; name?: string }[], devs: devs.docs as never as { id: number; name?: string }[] }
  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><h1>{tp.title}</h1><p>{tp.sub}</p></div></div>
      <div className="container">
        <div className="listing">
        {/* Same filter card as the projects page. Only what a buyer/tenant really decides on (Ahmed 2026-12-20: keep it simple):
            sale or rent, type, area, beds, price. Developer / residential-commercial still work from links (?developer= etc.). */}
        <div className="filters-wrap">
        <input type="checkbox" id="ft" className="ft-toggle" hidden />
        <label htmlFor="ft" className="ft-btn"><FontAwesomeIcon icon={faSliders} /> {l.filter}</label>
        <form key={qs(f)} className="filters" method="get" action={lp(lang, '/properties')} aria-label={x.title}>
          <h3>{l.filter}</h3>
          <div className="check-list seg">
            {[['', x.any], ['sale', x.sale], ['rent', x.rent]].map(([v, lab]) => (
              <label key={v}><input type="radio" name="purpose" value={v} defaultChecked={(f.purpose || '') === v} /><span className="chip">{lab}</span></label>
            ))}
          </div>
          <div className="field"><label htmlFor="fty">{l.type}</label>
            <FormSelect id="fty" name="type" label={l.type} defaultValue={f.type || ''} options={[{ v: '', l: x.any }, ...propertyTypeOptions.map((o) => ({ v: o.value, l: o.label[lang] }))]} />
          </div>
          <div className="field"><label htmlFor="fa">{l.area}</label>
            <SearchSelect none={NO_MATCH[lang === 'en' ? 'en' : 'ar']} id="fa" name="area" label={l.area} defaultValue={f.area || ''} options={[{ v: '', l: l.allAreas }, ...names.areas.map((a) => ({ v: String(a.id), l: a.name || '' }))]} />
          </div>
          <div className="field"><label htmlFor="fb">{l.beds}</label>
            <FormSelect id="fb" name="beds" label={l.beds} defaultValue={Number(f.beds) > 4 ? '4' : f.beds || ''} options={[{ v: '', l: l.anyBeds }, { v: '0', l: x.studio }, { v: '1', l: '1' }, { v: '2', l: '2' }, { v: '3', l: '3' }, { v: '4', l: '+4' }]} />
          </div>
          <div className="f-two">
            <div className="field"><label htmlFor="fmin">{l.min}</label><input id="fmin" name="min" type="number" inputMode="numeric" min={0} step={50000} defaultValue={f.min} /></div>
            <div className="field"><label htmlFor="fmax">{l.max}</label><input id="fmax" name="max" type="number" inputMode="numeric" min={0} step={50000} defaultValue={f.max} /></div>
          </div>
          {f.q && <input type="hidden" name="q" value={f.q} />}
          {f.completion && <input type="hidden" name="completion" value={f.completion} />}
          {f.developer && <input type="hidden" name="developer" value={f.developer} />}
          {f.category && <input type="hidden" name="category" value={f.category} />}
          <button className="btn btn-dark btn-block" type="submit">{l.show}</button>
          <Link href={lp(lang, '/properties')} className="muted f-clear">{l.clear}</Link>
        </form>
        </div>
        <div>
        {/* filters show at once; the results stream in behind a skeleton of the same size */}
        <Suspense key={qs(f, sp.sort ? { sort: sp.sort } : {})} fallback={<CardsSkeleton label={x.title} />}>
          <Results lang={lang} f={f} sortKey={sp.sort} sort={sort} names={names} />
        </Suspense>
        </div>
        </div>
      </div>
    </Shell>
  )
}

type Names = { areas: { id: number; name?: string }[]; devs: { id: number; name?: string }[] }

async function Results({ lang, f, sortKey, sort, names }: { lang: Lang; f: F; sortKey?: string; sort: string; names: Names }) {
  const tp = t(lang).prop
  const x = tp2(lang).filters
  const sl = tp2(lang).split
  const [s, res, pins] = await Promise.all([
    getSettings(lang),
    cachedFind({ collection: 'properties', overrideAccess: false, where: whereOf(f), sort: ['-featured', sort], limit: 60, depth: 1, locale: lang }),
    unitPins(lang, whereOf(f)),
  ])
  const nameOf = (list: { id: number; name?: string }[], id?: string) => list.find((d) => String(d.id) === id)?.name || ''
  const label = (k: Key): string => {
    const v = f[k] || ''
    switch (k) {
      case 'q': return `“${v}”`
      case 'completion': return v === 'offplan' ? tp.offplan : tp.ready
      case 'purpose': return v === 'rent' ? x.rent : x.sale
      case 'category': return v === 'commercial' ? x.commercial : x.residential
      case 'type': return propertyTypeOptions.find((o) => o.value === v)?.label[lang] || v
      case 'area': return nameOf(names.areas, v)
      case 'developer': return nameOf(names.devs, v)
      case 'beds': return v === '0' ? x.studio : `${v}${Number(v) >= 4 ? '+' : ''} ${t(lang).prop.beds}`
      case 'min': return `${x.min}: ${Number(v).toLocaleString('en-US')}`
      case 'max': return `${x.max}: ${Number(v).toLocaleString('en-US')}`
    }
  }
  const applied = KEYS.filter((k) => f[k])

  // nothing found: show the closest ones, the results with one filter less
  const less = (k: Key) => { const g = { ...f }; delete g[k]; return g }
  const near = res.docs.length || !applied.length ? null : (await Promise.all(applied.map(async (k) => ({ k, r: await cachedFind({ collection: 'properties', overrideAccess: false, where: whereOf(less(k)), sort: ['-featured', sort], limit: 3, depth: 1, locale: lang }) })))).filter((c) => c.r.totalDocs).sort((a, b) => a.r.totalDocs - b.r.totalDocs)[0] || null
  const cards = (docs: typeof res.docs) => <div className="grid">{docs.map((p, i) => <PropertyCard key={p.id} first={!i} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>

  return (
    <>
      <div className="list-top">
        <span className="muted" aria-live="polite">{x.results(res.totalDocs)}</span>
        <div className="sorts">
          {(['', 'low', 'high'] as const).map((k) => (
            <Link key={k || 'new'} className={`chip${(sortKey || '') === k ? ' on' : ''}`} href={lp(lang, `/properties${qs(f, k ? { sort: k } : {})}`)}>{x.sorts[k || 'new']}</Link>
          ))}
        </div>
        {applied.length > 0 && (
          <div className="pf-chips" aria-label={x.title}>
            {applied.map((k) => {
              const g = { ...f }
              delete g[k]
              return <Link key={k} className="chip on" href={lp(lang, `/properties${qs(g, sortKey ? { sort: sortKey } : {})}`)} aria-label={`${label(k)} ×`}>{label(k)} <span aria-hidden="true">×</span></Link>
            })}
            <Link className="chip" href={lp(lang, '/properties')}>{x.clear}</Link>
            <SaveSearch query={qs(f)} label={applied.map(label).join(' · ')} />
          </div>
        )}
      </div>

      {res.docs.length ? (
        <SplitMap pins={pins} openLabel={tp2(lang).map.open} mapLabel={sl.map} listLabel={sl.list}>{cards(res.docs)}</SplitMap>
      ) : near ? (
        <>
          <div className="near"><p>{x.empty}</p><Link href={lp(lang, `/properties${qs(less(near.k), sortKey ? { sort: sortKey } : {})}`)}>{sl.near(label(near.k))}</Link></div>
          {cards(near.r.docs)}
        </>
      ) : (
        <div className="empty">
          <p style={{ fontSize: 18, color: '#111', marginBottom: 6 }}>{x.empty}</p>
          <p>{tp.noneSub}</p>
          <p className="muted" style={{ marginTop: 10 }}>{x.emptyAsk}</p>
        </div>
      )}
    </>
  )
}
