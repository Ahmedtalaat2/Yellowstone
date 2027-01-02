import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectCard } from '@/components/site/ProjectCard'
import { ProjectFilters } from '@/components/site/ProjectFilters'
import { AppliedChips, chipLabel, type PNames } from '@/components/site/AppliedChips'
import { SplitMap } from '@/components/site/SplitMap'
import { PKEYS, cleanProjects, query, whereProjects, without } from '@/lib/projectFilters'
import { projectPins } from '@/lib/pins'
import { tp2 } from '@/lib/i18n-platform'
import { asLang, lp, t } from '@/lib/i18n'

// reads the visitor's filters/login on each visit (kept explicit so the GitHub build without a database marks it the same)
export const dynamic = 'force-dynamic'

type LP = Promise<{ lang: string }>

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const l = t(lang).list
  return { title: l.metaTitle, description: l.metaDesc, alternates: { canonical: lp(lang, '/projects'), languages: { ar: '/projects', en: '/en/projects' } } }
}

type SP = Promise<Record<string, string | undefined>>
const PER = 12

export default async function ProjectsPage({ searchParams, params }: { searchParams: SP; params: LP }) {
  const lang = asLang((await params).lang)
  const l = t(lang).list
  const sl = tp2(lang).split
  const sp = await searchParams
  const s = await getSettings(lang)
  const f = cleanProjects(sp)
  const sortKey = sp.sort === 'price-asc' || sp.sort === 'price-desc' ? sp.sort : ''
  const sort = sortKey === 'price-asc' ? 'startingPrice' : sortKey === 'price-desc' ? '-startingPrice' : ['-featured', 'sortOrder', '-createdAt']
  const page = Math.max(1, Math.floor(Number(sp.page)) || 1)
  const find = (g: typeof f, limit: number, pg = 1) => cachedFind({ collection: 'projects', overrideAccess: false, where: whereProjects(g), sort, limit, page: pg, depth: 1, locale: lang })

  const [res, pins, areas, devs] = await Promise.all([
    find(f, PER, page),
    projectPins(lang, whereProjects(f)),
    cachedFind({ collection: 'areas', limit: 100, sort: 'name', locale: lang, depth: 0 }),
    f.developer ? cachedFind({ collection: 'developers', limit: 300, locale: lang, depth: 0, select: { name: true, slug: true } as never }) : null,
  ])
  const names: PNames = { areas: areas.docs, devs: (devs?.docs ?? []) as never }
  const keep: Record<string, string> = sortKey ? { sort: sortKey } : {}

  // nothing found: show the closest ones, the results with one filter less
  let near: { label: string; href: string; res: typeof res } | null = null
  const on = PKEYS.filter((k) => f[k])
  if (!res.totalDocs && on.length) {
    const tries = await Promise.all(on.map(async (k) => ({ k, r: await find(without(f, k), 3) })))
    const best = tries.filter((x) => x.r.totalDocs).sort((a, b) => a.r.totalDocs - b.r.totalDocs)[0]
    if (best) near = { label: chipLabel(f, best.k, lang, names), href: lp(lang, `/projects${query(without(f, best.k), keep)}`), res: best.r }
  }
  const cards = (docs: typeof res.docs) => <div className="grid">{docs.map((p, i) => <ProjectCard key={p.id} first={!i} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>

  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><h1>{l.title}</h1></div></div>
      <div className="container listing">
        <ProjectFilters key={query(f)} lang={lang} f={f} path="/projects" areas={areas.docs} />
        <div>
          <div className="list-top">
            <span className="muted" aria-live="polite">{l.showing(res.docs.length, res.totalDocs)}</span>
            <div className="sorts">
              {([['', l.newest], ['price-asc', l.low], ['price-desc', l.high]] as const).map(([k, n]) => <Link key={k || 'new'} className={`chip${sortKey === k ? ' on' : ''}`} href={lp(lang, `/projects${query(f, k ? { sort: k } : {})}`)}>{n}</Link>)}
            </div>
            <AppliedChips lang={lang} f={f} path="/projects" names={names} keep={keep} />
          </div>
          {res.docs.length ? (
            <SplitMap pins={pins} openLabel={tp2(lang).map.open} mapLabel={sl.map} listLabel={sl.list}>
              {cards(res.docs)}
              {res.totalPages > 1 && (
                <nav className="pager" aria-label={l.pages}>
                  {Array.from({ length: res.totalPages }, (_, i) => i + 1).map((n) => (
                    <Link key={n} href={lp(lang, `/projects${query(f, { ...keep, page: String(n) })}`)} className={n === page ? 'on' : ''}>{n}</Link>
                  ))}
                </nav>
              )}
            </SplitMap>
          ) : near ? (
            <>
              <div className="near"><p>{l.none}</p><Link href={near.href}>{sl.near(near.label)}</Link></div>
              {cards(near.res.docs)}
            </>
          ) : (
            <div className="empty">
              <p style={{ fontSize: 18, color: '#111', marginBottom: 6 }}>{l.none}</p>
              <p>{l.noneSub}</p>
            </div>
          )}
        </div>
      </div>
    </Shell>
  )
}
