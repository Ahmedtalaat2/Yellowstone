import { FormSelect } from '@/components/site/FormSelect'
import { SearchSelect } from '@/components/site/SearchSelect'
import { NO_MATCH } from '@/lib/fold'
import type { Metadata } from 'next'
import type { Where } from 'payload'
import { Shell } from '@/components/site/Shell'
import { MapView } from '@/components/platform/MapView'
import { cachedFind } from '@/lib/payload'
import { projectPins } from '@/lib/pins'
import { asLang, lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { statusOptions } from '@/collections/Projects'

// reads the visitor's filters/login on each visit (kept explicit so the GitHub build without a database marks it the same)
export const dynamic = 'force-dynamic'

export const revalidate = 300
type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>

export async function generateMetadata({ params, searchParams }: { params: LP; searchParams: SP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const x = tp2(lang).map
  const sp = await searchParams
  const filtered = Boolean(sp.developer || sp.area || sp.status)
  return { title: x.title, description: x.sub, alternates: { canonical: lp(lang, '/map'), languages: { ar: '/map', en: '/en/map' } }, robots: filtered ? { index: false, follow: true } : undefined }
}

const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined)

export default async function MapPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const x = tp2(lang).map
  const sp = await searchParams
  const dev = num(sp.developer)
  const area = num(sp.area)
  const status = statusOptions.some((o) => o.value === sp.status) ? sp.status : undefined
  const and: Where[] = []
  if (dev) and.push({ developer: { equals: dev } })
  if (area) and.push({ area: { equals: area } })
  if (status) and.push({ status: { equals: status } })
  const [pins, devs, areas] = await Promise.all([
    projectPins(lang, and.length ? { and } : undefined),
    cachedFind({ collection: 'developers', limit: 300, depth: 0, sort: 'name', locale: lang, select: { name: true } as never }),
    cachedFind({ collection: 'areas', limit: 300, depth: 0, sort: 'name', locale: lang, select: { name: true } as never }),
  ])
  const opts = (docs: unknown[]) => (docs as { id: number; name: string }[]).map((d) => ({ v: String(d.id), l: d.name }))
  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><h1>{x.title}</h1><p>{x.sub}</p></div></div>
      <div className="container" style={{ padding: '24px 0 80px' }}>
        <form className="pf-filters" method="get">
          <label className="pf-field"><span>{x.developer}</span><SearchSelect className="input" none={NO_MATCH[lang === 'en' ? 'en' : 'ar']} id="md" name="developer" label={x.developer} defaultValue={dev ? String(dev) : ''} options={[{ v: '', l: x.all }, ...opts(devs.docs)]} /></label>
          <label className="pf-field"><span>{x.area}</span><SearchSelect className="input" none={NO_MATCH[lang === 'en' ? 'en' : 'ar']} id="ma" name="area" label={x.area} defaultValue={area ? String(area) : ''} options={[{ v: '', l: x.all }, ...opts(areas.docs)]} /></label>
          <label className="pf-field"><span>{x.status}</span><FormSelect className="input" id="mst" name="status" label={x.status} defaultValue={status ? String(status) : ''} options={[{ v: '', l: x.all }, ...statusOptions.map((o) => ({ v: o.value, l: o.label[lang] }))]} /></label>
          <button className="btn btn-dark" type="submit">{tp2(lang).filters.apply}</button>
        </form>
        <p className="muted" aria-live="polite" style={{ margin: '12px 0' }}>{pins.length ? x.count(pins.length) : x.none}</p>
        <MapView pins={pins} height={560} openLabel={x.open} label={x.title} />
      </div>
    </Shell>
  )
}
