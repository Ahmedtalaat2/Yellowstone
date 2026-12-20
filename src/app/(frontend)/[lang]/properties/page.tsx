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
import { CardsSkeleton } from '@/components/site/Skeleton'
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
  return { title: tp.metaTitle, description: tp.metaDesc, alternates: { canonical: lp(lang, `/properties${main ? qs(f) : ''}`) }, robots: main ? undefined : { index: false, follow: true } }
}

export default async function PropertiesPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const tp = t(lang).prop
  const x = tp2(lang).filters
  const sp = await searchParams
  const f = clean(sp)
  const sort = sp.sort === 'low' ? 'price' : sp.sort === 'high' ? '-price' : '-createdAt'
  const [areas, devs] = await Promise.all([
    cachedFind({ collection: 'areas', limit: 200, depth: 0, locale: lang, sort: 'name', select: { name: true } as never }),
    cachedFind({ collection: 'developers', limit: 200, depth: 0, locale: lang, sort: 'name', select: { name: true } as never }),
  ])
  const names = { areas: areas.docs as never as { id: number; name?: string }[], devs: devs.docs as never as { id: number; name?: string }[] }
  return (
    <Shell lang={lang}>
      <h1 className="sr-only">{tp.metaTitle}</h1>
      <div className="container" style={{ padding: '28px 0 80px' }}>
        <form className="pf-filters" method="get" action={lp(lang, '/properties')} aria-label={x.title}>
          <Sel name="purpose" label={x.purpose} value={f.purpose} opts={[['sale', x.sale], ['rent', x.rent]]} any={x.any} />
          <Sel name="category" label={x.category} value={f.category} opts={[['residential', x.residential], ['commercial', x.commercial]]} any={x.any} />
          <Sel name="type" label={x.type} value={f.type} opts={propertyTypeOptions.map((o) => [o.value, o.label[lang]])} any={x.any} />
          <Sel name="area" label={x.area} value={f.area} opts={(areas.docs as never as { id: number; name: string }[]).map((a) => [String(a.id), a.name])} any={x.any} />
          <Sel name="developer" label={x.developer} value={f.developer} opts={(devs.docs as never as { id: number; name: string }[]).map((a) => [String(a.id), a.name])} any={x.any} />
          <Sel name="beds" label={x.beds} value={f.beds} opts={[['0', x.studio], ['1', '1'], ['2', '2'], ['3', '3'], ['4', '4+']]} any={x.any} />
          <label className="pf-field"><span>{x.min}</span><input name="min" type="number" inputMode="numeric" min={0} step={50000} defaultValue={f.min} placeholder="0" /></label>
          <label className="pf-field"><span>{x.max}</span><input name="max" type="number" inputMode="numeric" min={0} step={50000} defaultValue={f.max} placeholder="∞" /></label>
          <Sel name="sort" label={x.sort} value={sp.sort} opts={[['low', x.sorts.low], ['high', x.sorts.high]]} any={x.sorts.new} />
          <button className="btn btn-dark" type="submit">{x.apply}</button>
        </form>

        {/* filters show at once; the results stream in behind a skeleton of the same size */}
        <Suspense key={qs(f, sp.sort ? { sort: sp.sort } : {})} fallback={<CardsSkeleton label={x.title} />}>
          <Results lang={lang} f={f} sortKey={sp.sort} sort={sort} names={names} />
        </Suspense>
      </div>
    </Shell>
  )
}

type Names = { areas: { id: number; name?: string }[]; devs: { id: number; name?: string }[] }

async function Results({ lang, f, sortKey, sort, names }: { lang: Lang; f: F; sortKey?: string; sort: string; names: Names }) {
  const tp = t(lang).prop
  const x = tp2(lang).filters
  const [s, res] = await Promise.all([
    getSettings(lang),
    cachedFind({ collection: 'properties', overrideAccess: false, where: whereOf(f), sort: ['-featured', sort], limit: 60, depth: 1, locale: lang }),
  ])
  const nameOf = (list: { id: number; name?: string }[], id?: string) => list.find((d) => String(d.id) === id)?.name || ''
  const label = (k: Key): string => {
    const v = f[k] || ''
    switch (k) {
      case 'purpose': return v === 'rent' ? x.rent : x.sale
      case 'category': return v === 'commercial' ? x.commercial : x.residential
      case 'type': return propertyTypeOptions.find((o) => o.value === v)?.label[lang] || v
      case 'area': return nameOf(names.areas, v)
      case 'developer': return nameOf(names.devs, v)
      case 'beds': return v === '0' ? x.studio : `${v}${v === '4' ? '+' : ''} ${t(lang).prop.beds}`
      case 'min': return `${x.min}: ${Number(v).toLocaleString('en-US')}`
      case 'max': return `${x.max}: ${Number(v).toLocaleString('en-US')}`
    }
  }
  const applied = KEYS.filter((k) => f[k])

  // nothing found: tell which single filter to drop to get results (Baymard: never a dead end)
  let tryDrop: { k: Key; n: number } | null = null
  if (!res.docs.length && applied.length) {
    const counts = await Promise.all(applied.map(async (k) => {
      const g = { ...f }
      delete g[k]
      const r = await cachedFind({ collection: 'properties', overrideAccess: false, where: whereOf(g), limit: 1, depth: 0, select: { title: true } as never })
      return { k, n: r.totalDocs }
    }))
    tryDrop = counts.filter((c) => c.n > 0).sort((a, b) => b.n - a.n)[0] || null
  }

  return (
    <>
      <div className="list-top">
        <span className="muted" aria-live="polite">{x.results(res.totalDocs)}</span>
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
        <div className="grid">{res.docs.map((p) => <PropertyCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
      ) : (
        <div className="empty">
          <p style={{ fontSize: 18, color: '#111', marginBottom: 6 }}>{x.empty}</p>
          {tryDrop ? (
            <p><Link className="btn btn-dark" href={lp(lang, `/properties${qs(Object.fromEntries(Object.entries(f).filter(([k]) => k !== tryDrop!.k)))}`)}>{x.emptyTry(tryDrop.n, label(tryDrop.k))}</Link></p>
          ) : <p>{tp.noneSub}</p>}
          <p className="muted" style={{ marginTop: 10 }}>{x.emptyAsk}</p>
        </div>
      )}
    </>
  )
}

function Sel({ name, label, value, opts, any }: { name: string; label: string; value?: string; opts: string[][]; any: string }) {
  return (
    <label className="pf-field">
      <span>{label}</span>
      <select name={name} defaultValue={value || ''}>
        <option value="">{any}</option>
        {opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  )
}

