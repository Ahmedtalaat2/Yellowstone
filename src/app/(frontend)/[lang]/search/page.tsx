import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectCard } from '@/components/site/ProjectCard'
import { PropertyCard } from '@/components/site/PropertyCard'
import { ProjectFilters } from '@/components/site/ProjectFilters'
import { AppliedChips, chipLabel, type PNames } from '@/components/site/AppliedChips'
import { SplitMap } from '@/components/site/SplitMap'
import { PKEYS, cleanProjects, query, whereProjects, without, type PF } from '@/lib/projectFilters'
import { clean, whereOf, type F } from '@/lib/unitFilters'
import { projectPins, unitPins } from '@/lib/pins'
import { tp2 } from '@/lib/i18n-platform'
import { asLang, lp, t } from '@/lib/i18n'

export const dynamic = 'force-dynamic'

type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>
const PER = 6

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  return { title: tp2(lang).split.title, robots: { index: false, follow: true }, alternates: { canonical: lp(lang, '/search'), languages: { ar: '/search', en: '/en/search' } } }
}

/** One search, both answers: matching projects and matching units. */
export default async function SearchPage({ searchParams, params }: { searchParams: SP; params: LP }) {
  const lang = asLang((await params).lang)
  const x = tp2(lang).split
  const f = cleanProjects(await searchParams)
  const [s, areas, devs] = await Promise.all([
    getSettings(lang),
    cachedFind({ collection: 'areas', limit: 100, sort: 'name', locale: lang, depth: 0 }),
    cachedFind({ collection: 'developers', limit: 300, locale: lang, depth: 0, select: { name: true, slug: true } as never }),
  ])
  const names: PNames = { areas: areas.docs, devs: devs.docs as never }
  const idOf = (list: { id: number; slug?: string | null }[], slug?: string) => (slug ? String(list.find((d) => d.slug === slug)?.id ?? 0) : undefined)
  // the same choices in the words of the units page
  const units = (g: PF): F => clean({
    q: g.q, type: g.type, beds: g.beds, min: g.min, max: g.max, area: idOf(areas.docs, g.area), developer: idOf(devs.docs as never, g.developer),
    purpose: g.status === 'rent' ? 'rent' : g.status ? 'sale' : undefined, completion: g.status === 'offplan' ? 'offplan' : g.status === 'ready' ? 'ready' : undefined,
  })
  const find = async (g: PF) => {
    const [projects, props] = await Promise.all([
      cachedFind({ collection: 'projects', overrideAccess: false, where: whereProjects(g), sort: ['-featured', 'sortOrder', '-createdAt'], limit: PER, depth: 1, locale: lang }),
      // a project feature (sea view, golden visa...) is not recorded on units
      g.feature ? null : cachedFind({ collection: 'properties', overrideAccess: false, where: whereOf(units(g)), sort: ['-featured', '-createdAt'], limit: PER, depth: 1, locale: lang }),
    ])
    return { projects, props, n: projects.totalDocs + (props?.totalDocs ?? 0) }
  }
  let res = await find(f)
  let used = f
  let near: string | null = null
  const on = PKEYS.filter((k) => f[k])
  if (!res.n && on.length) {
    const tries = await Promise.all(on.map(async (k) => ({ k, r: await find(without(f, k)) })))
    const best = tries.filter((y) => y.r.n).sort((a, b) => a.r.n - b.r.n)[0]
    if (best) { res = best.r; used = without(f, best.k); near = chipLabel(f, best.k, lang, names) }
  }
  const pins = res.n ? (await Promise.all([projectPins(lang, whereProjects(used)), used.feature ? [] : unitPins(lang, whereOf(units(used)))])).flat() : []
  const { projects, props } = res
  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><h1>{x.title}</h1></div></div>
      <div className="container listing">
        <ProjectFilters key={query(f)} lang={lang} f={f} path="/search" areas={areas.docs} />
        <div>
          <div className="list-top">
            <span className="muted" aria-live="polite">{near ? x.count(0, 0) : x.count(projects.totalDocs, props?.totalDocs ?? 0)}</span>
            <AppliedChips lang={lang} f={f} path="/search" names={names} />
          </div>
          {near && <div className="near"><p>{t(lang).list.none}</p><Link href={lp(lang, `/search${query(used)}`)}>{x.near(near)}</Link></div>}
          {res.n ? (
            <SplitMap pins={pins} openLabel={tp2(lang).map.open} mapLabel={x.map} listLabel={x.list}>
              {projects.docs.length > 0 && (
                <section className="found">
                  <div className="found-h"><h2>{x.projects}</h2>{projects.totalDocs > projects.docs.length && <Link className="more" href={lp(lang, `/projects${query(used)}`)}>{x.all(projects.totalDocs)}</Link>}</div>
                  <div className="grid">{projects.docs.map((p, i) => <ProjectCard key={p.id} first={!i} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
                </section>
              )}
              {!!props?.docs.length && (
                <section className="found">
                  <div className="found-h"><h2>{x.units}</h2>{props.totalDocs > props.docs.length && <Link className="more" href={lp(lang, `/properties${query(units(used))}`)}>{x.all(props.totalDocs)}</Link>}</div>
                  <div className="grid">{props.docs.map((p, i) => <PropertyCard key={p.id} first={!projects.docs.length && !i} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
                </section>
              )}
            </SplitMap>
          ) : (
            <div className="empty">
              <p style={{ fontSize: 18, color: '#111', marginBottom: 6 }}>{t(lang).list.none}</p>
              <p>{t(lang).list.noneSub}</p>
            </div>
          )}
        </div>
      </div>
    </Shell>
  )
}
