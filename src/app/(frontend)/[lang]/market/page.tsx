import type { Metadata } from 'next'
import Link from 'next/link'
import { Shell } from '@/components/site/Shell'
import { Change, Spark, fmtBig, fmtNum } from '@/components/platform/MarketBits'
import { cachedFind } from '@/lib/payload'
import { boardRows, loadStats, marketIndex } from '@/lib/market'
import { asLang, lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'

// reads the visitor's filters/login on each visit (kept explicit so the GitHub build without a database marks it the same)
export const dynamic = 'force-dynamic'

export const revalidate = 600
type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>

export async function generateMetadata({ params, searchParams }: { params: LP; searchParams: SP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const x = tp2(lang).market
  const sp = await searchParams
  return { title: x.title, description: x.sub, alternates: { canonical: lp(lang, '/market') }, robots: sp.sort || sp.kind ? { index: false, follow: true } : undefined }
}

const SORTS = ['volume', 'up', 'down', 'yield'] as const

export default async function MarketPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const x = tp2(lang).market
  const sp = await searchParams
  const kind = sp.kind === 'rent' ? 'rent' : 'sale'
  const sort = (SORTS as readonly string[]).includes(sp.sort || '') ? (sp.sort as (typeof SORTS)[number]) : 'volume'
  const [stats, areas] = await Promise.all([
    loadStats({ emirate: { equals: 'dubai' } }),
    cachedFind({ collection: 'areas', limit: 500, depth: 0, locale: lang, select: { name: true, slug: true } as never }),
  ])
  const areaById = new Map((areas.docs as unknown as { id: number; name: string; slug: string }[]).map((a) => [a.id, a]))
  let rows = boardRows(stats, kind)
  const latest = rows.reduce((m, r) => (r.month > m ? r.month : m), '')
  rows = rows.filter((r) => r.month === latest) // only areas with figures for the latest month
  const by = { volume: (a: typeof rows[0], b: typeof rows[0]) => b.count - a.count, up: (a: typeof rows[0], b: typeof rows[0]) => (b.mom ?? -1e9) - (a.mom ?? -1e9), down: (a: typeof rows[0], b: typeof rows[0]) => (a.mom ?? 1e9) - (b.mom ?? 1e9), yield: (a: typeof rows[0], b: typeof rows[0]) => (b.yieldPct ?? -1) - (a.yieldPct ?? -1) }
  rows.sort(by[sort])
  const idx = marketIndex(stats, kind)
  const cur = idx[idx.length - 1]
  const prev = idx[idx.length - 2]
  const yearAgo = idx.find((p) => cur && p.month === `${Number(cur.month.slice(0, 4)) - 1}${cur.month.slice(4)}`)
  const pc = (a?: number | null, b?: number | null) => (a && b ? Math.round(((a - b) / b) * 1000) / 10 : null)
  const name = (r: typeof rows[0]) => (r.areaId && areaById.get(r.areaId)?.name) || r.areaKey.replace(/\b\w/g, (c) => c.toUpperCase())
  const href = (q: Record<string, string>) => lp(lang, `/market?${new URLSearchParams({ kind, sort, ...q })}`)
  const movers = [...rows].filter((r) => r.mom != null).sort((a, b) => Math.abs(b.mom!) - Math.abs(a.mom!)).slice(0, 14)

  return (
    <Shell lang={lang}>
      <div className="mk">
        <div className="container mk-head">
          <h1>{x.title}</h1>
          <p>{x.sub}</p>
          <div className="mk-seg" role="tablist" aria-label={x.title}>
            {(['sale', 'rent'] as const).map((k) => <Link key={k} role="tab" aria-selected={k === kind} className={k === kind ? 'on' : ''} href={lp(lang, `/market?${new URLSearchParams({ kind: k, sort })}`)}>{x[k]}</Link>)}
          </div>
        </div>

        {movers.length > 0 && (
          <div className="mk-ticker" aria-hidden="true">
            <div className="mk-ticker-in">
              {[...movers, ...movers].map((r, i) => <span key={i}><b>{name(r)}</b> {fmtNum(r.avgSqft || r.avgPrice)} <Change v={r.mom} /></span>)}
            </div>
          </div>
        )}

        <div className="container mk-body">
          {!rows.length ? (
            <div className="mk-empty">{x.empty}</div>
          ) : (
            <>
              <div className="mk-tiles">
                <div className="mk-tile big">
                  <span>{x.index} · {kind === 'sale' ? x.perSqft : x.avgRent}</span>
                  <b dir="ltr">{fmtNum(cur?.avg)}</b>
                  <div className="mk-tile-row"><Change v={pc(cur?.avg, prev?.avg)} /> <small>{x.mom}</small> <Change v={pc(cur?.avg, yearAgo?.avg)} /> <small>{x.yoy}</small></div>
                  <Spark values={idx.slice(-12).map((p) => p.avg || 0).filter(Boolean)} w={260} h={60} />
                </div>
                <div className="mk-tile"><span>{x.total}</span><b dir="ltr">{fmtNum(cur?.count)}</b><Change v={pc(cur?.count, prev?.count)} /></div>
                <div className="mk-tile"><span>{x.volume}</span><b>{fmtBig(cur?.total, lang)}</b><small>{lang === 'en' ? 'AED' : 'درهم'}</small></div>
                <div className="mk-tile"><span>{x.month}</span><b dir="ltr">{latest}</b></div>
              </div>

              <nav className="mk-sorts" aria-label={x.title}>
                {SORTS.map((s) => <Link key={s} className={`chip${s === sort ? ' on' : ''}`} aria-current={s === sort ? 'true' : undefined} href={href({ sort: s })}>{x.sorts[s]}</Link>)}
              </nav>

              <div className="mk-table" role="table" aria-label={x.title}>
                <div className="mk-tr mk-th" role="row">
                  <span role="columnheader">{x.area}</span>
                  <span role="columnheader">{kind === 'sale' ? x.perSqft : x.avgRent}</span>
                  <span role="columnheader">{x.mom}</span>
                  <span role="columnheader" className="hide-s">{x.yoy}</span>
                  <span role="columnheader" className="hide-s">{x.deals}</span>
                  <span role="columnheader" className="hide-s">{x.yield}</span>
                  <span role="columnheader" className="hide-s">{x.trend}</span>
                </div>
                {rows.map((r) => {
                  const a = r.areaId ? areaById.get(r.areaId) : undefined
                  return (
                    <div className="mk-tr" role="row" key={r.areaKey}>
                      <span role="cell" className="mk-name">{a ? <Link href={lp(lang, `/areas/${a.slug}`)}>{a.name}</Link> : name(r)}</span>
                      <span role="cell" dir="ltr" className="mk-num">{fmtNum(kind === 'sale' ? r.avgSqft || r.avgPrice : r.avgPrice)}</span>
                      <span role="cell"><Change v={r.mom} /></span>
                      <span role="cell" className="hide-s"><Change v={r.yoy} /></span>
                      <span role="cell" className="hide-s mk-num" dir="ltr">{fmtNum(r.count)}</span>
                      <span role="cell" className="hide-s mk-num" dir="ltr">{r.yieldPct != null ? `${r.yieldPct}%` : '—'}</span>
                      <span role="cell" className="hide-s"><Spark values={r.series} /></span>
                    </div>
                  )
                })}
              </div>
            </>
          )}
          <p className="mk-src">{x.source} · {x.disclaimer}</p>
        </div>
      </div>
    </Shell>
  )
}
