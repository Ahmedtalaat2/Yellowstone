import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { PropertyCard } from '@/components/site/PropertyCard'
import { asLang, lp, t } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { propertyTypeOptions } from '@/collections/Projects'

export const revalidate = 60
type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>

const KEYS = ['purpose', 'category', 'type', 'area', 'developer', 'beds', 'min', 'max'] as const
type Key = (typeof KEYS)[number]
type F = Partial<Record<Key, string>>

const clean = (sp: Record<string, string | undefined>): F => {
  const f: F = {}
  if (sp.purpose === 'sale' || sp.purpose === 'rent') f.purpose = sp.purpose
  if (sp.category === 'residential' || sp.category === 'commercial') f.category = sp.category
  if (sp.type && propertyTypeOptions.some((o) => o.value === sp.type)) f.type = sp.type
  for (const k of ['area', 'developer', 'beds', 'min', 'max'] as const) if (sp[k] && /^\d+$/.test(sp[k]!)) f[k] = sp[k]
  return f
}

const whereOf = (f: F): Where => {
  const and: Where[] = [{ availability: { in: ['available', 'reserved'] } }]
  if (f.purpose) and.push({ purpose: { equals: f.purpose } })
  if (f.category) and.push(f.category === 'residential' ? { or: [{ category: { equals: 'residential' } }, { category: { exists: false } }] } : { category: { equals: f.category } })
  if (f.type) and.push({ type: { equals: f.type } })
  if (f.area) and.push({ area: { equals: Number(f.area) } })
  if (f.developer) and.push({ developer: { equals: Number(f.developer) } })
  if (f.beds) and.push(Number(f.beds) >= 4 ? { bedrooms: { greater_than_equal: 4 } } : { bedrooms: { equals: Number(f.beds) } })
  if (f.min) and.push({ price: { greater_than_equal: Number(f.min) } })
  if (f.max) and.push({ price: { less_than_equal: Number(f.max) } })
  return { and }
}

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
  const s = await getSettings(lang)
  const [res, areas, devs] = await Promise.all([
    cachedFind({ collection: 'properties', overrideAccess: false, where: whereOf(f), sort: ['-featured', sort], limit: 60, depth: 1, locale: lang }),
    cachedFind({ collection: 'areas', limit: 200, depth: 0, locale: lang, sort: 'name', select: { name: true } as never }),
    cachedFind({ collection: 'developers', limit: 200, depth: 0, locale: lang, sort: 'name', select: { name: true } as never }),
  ])
  const nameOf = (list: { id: number; name?: string }[], id?: string) => list.find((d) => String(d.id) === id)?.name || ''
  const label = (k: Key): string => {
    const v = f[k] || ''
    switch (k) {
      case 'purpose': return v === 'rent' ? x.rent : x.sale
      case 'category': return v === 'commercial' ? x.commercial : x.residential
      case 'type': return propertyTypeOptions.find((o) => o.value === v)?.label[lang] || v
      case 'area': return nameOf(areas.docs as never, v)
      case 'developer': return nameOf(devs.docs as never, v)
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

        <div className="list-top">
          <span className="muted" aria-live="polite">{x.results(res.totalDocs)}</span>
          {applied.length > 0 && (
            <div className="pf-chips" aria-label={x.title}>
              {applied.map((k) => {
                const g = { ...f }
                delete g[k]
                return <Link key={k} className="chip on" href={lp(lang, `/properties${qs(g, sp.sort ? { sort: sp.sort } : {})}`)} aria-label={`${label(k)} ×`}>{label(k)} <span aria-hidden="true">×</span></Link>
              })}
              <Link className="chip" href={lp(lang, '/properties')}>{x.clear}</Link>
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
      </div>
    </Shell>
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

