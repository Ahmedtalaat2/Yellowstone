import type { Metadata } from 'next'
import Link from 'next/link'
import { Shell } from '@/components/site/Shell'
import { Change, Spark, fmtBig, fmtNum } from '@/components/platform/MarketBits'
import { AreaChart, BarChart, CompareBars, monthLabel } from '@/components/platform/MarketCharts'
import { cachedFind } from '@/lib/payload'
import { boardRows, loadStats, marketIndex } from '@/lib/market'
import { asLang, lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { MarketCompare } from '@/components/platform/MarketCompare'
import { DldList, DldStock, TeamBrokers } from '@/components/platform/MarketLists'

// reads the visitor's filters/login on each visit (kept explicit so the GitHub build without a database marks it the same)
export const dynamic = 'force-dynamic'

export const revalidate = 600
type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>

export async function generateMetadata({ params, searchParams }: { params: LP; searchParams: SP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const x = tp2(lang).market
  const sp = await searchParams
  return { title: x.title, description: x.sub, alternates: { canonical: lp(lang, '/market'), languages: { ar: '/market', en: '/en/market' } }, robots: sp.sort || sp.kind || sp.q || sp.page || sp.cmp ? { index: false, follow: true } : undefined }
}

const SORTS = ['volume', 'up', 'down', 'yield'] as const
// the Dubai Land Department open-data sections, in the order of their website («وسطاء» is our own team)
const TABS = ['sale', 'rent', 'valuation', 'project', 'land', 'building', 'unit', 'broker', 'developer'] as const
const TAB_NAMES: Record<string, { ar: string; en: string }> = {
  sale: { ar: 'بيع', en: 'Sales' }, rent: { ar: 'إيجار', en: 'Rents' }, valuation: { ar: 'تقييمات', en: 'Valuations' }, project: { ar: 'مشاريع', en: 'Projects' },
  land: { ar: 'أراضي', en: 'Lands' }, building: { ar: 'مباني', en: 'Buildings' }, unit: { ar: 'وحدات', en: 'Units' }, broker: { ar: 'وسطاء', en: 'Brokers' }, developer: { ar: 'مطوّرون', en: 'Developers' },
}

export default async function MarketPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const x = tp2(lang).market
  const sp = await searchParams
  const view = ((TABS as readonly string[]).includes(sp.kind || '') ? sp.kind : 'sale') as (typeof TABS)[number]
  const kind = view === 'rent' || view === 'valuation' ? view : 'sale'
  const sort = (SORTS as readonly string[]).includes(sp.sort || '') ? (sp.sort as (typeof SORTS)[number]) : 'volume'
  const q = String(sp.q || '').trim().slice(0, 60)
  // a search also looks for a project or unit on the site with that name, so the visitor can jump straight to it
  const live = { _status: { equals: 'published' } }
  const [stats, areas, projHits, unitHits] = await Promise.all([
    loadStats({ emirate: { equals: 'dubai' } }),
    cachedFind({ collection: 'areas', limit: 500, depth: 0, locale: lang, select: { name: true, slug: true } as never }),
    q ? cachedFind({ collection: 'projects', limit: 6, depth: 0, locale: lang, where: { and: [live, { title: { like: q } }] } as never, select: { title: true, slug: true } as never }) : null,
    q ? cachedFind({ collection: 'properties', limit: 6, depth: 0, locale: lang, where: { and: [live, { title: { like: q } }] } as never, select: { title: true, slug: true } as never }) : null,
  ])
  const hits = [
    ...((projHits?.docs || []) as unknown as { title: string; slug: string }[]).map((d) => ({ ...d, href: lp(lang, `/projects/${d.slug}`), tag: lang === 'en' ? 'Project' : 'مشروع' })),
    ...((unitHits?.docs || []) as unknown as { title: string; slug: string }[]).map((d) => ({ ...d, href: lp(lang, `/properties/${d.slug}`), tag: lang === 'en' ? 'Unit' : 'وحدة' })),
  ]
  const areaById = new Map((areas.docs as unknown as { id: number; name: string; slug: string }[]).map((a) => [a.id, a]))
  let rows = boardRows(stats, kind)
  const latest = rows.reduce((m, r) => (r.month > m ? r.month : m), '')
  rows = rows.filter((r) => r.month === latest) // only areas with figures for the latest month
  const by = { volume: (a: typeof rows[0], b: typeof rows[0]) => b.count - a.count, up: (a: typeof rows[0], b: typeof rows[0]) => (b.mom ?? -1e9) - (a.mom ?? -1e9), down: (a: typeof rows[0], b: typeof rows[0]) => (a.mom ?? 1e9) - (b.mom ?? 1e9), yield: (a: typeof rows[0], b: typeof rows[0]) => (b.yieldPct ?? -1) - (a.yieldPct ?? -1) }
  rows.sort(by[sort])
  const allCount = rows.length
  const idx = marketIndex(stats, kind)
  const cur = idx[idx.length - 1]
  const prev = idx[idx.length - 2]
  const last12 = idx.slice(-12)
  const yearAgo = idx.find((p) => cur && p.month === `${Number(cur.month.slice(0, 4)) - 1}${cur.month.slice(4)}`)
  const pc = (a?: number | null, b?: number | null) => (a && b ? Math.round(((a - b) / b) * 1000) / 10 : null)
  // the site's own area name first, then the DLD name in the page language, then the other one
  const name = (r: typeof rows[0]) => (r.areaId && areaById.get(r.areaId)?.name) || (lang === 'en' ? r.nameEn || r.nameAr : r.nameAr || r.nameEn) || r.areaKey.replace(/\b\w/g, (c) => c.toUpperCase())
  const fold = (t: string) => t.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()
  const movers0 = rows
  const allRows = rows
  if (q) { const f = fold(q); rows = rows.filter((r) => { const a = r.areaId ? areaById.get(r.areaId) : undefined; return fold(`${a?.name || ''} ${r.areaKey} ${r.nameAr || ''} ${r.nameEn || ''}`).includes(f) }) }
  // the board shows 6 areas a page; numbered pages for the whole market
  const PER = 6
  const pages = Math.max(1, Math.ceil(rows.length / PER))
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1))
  const pageRows = rows.slice((page - 1) * PER, page * PER)
  const cmpKeep: Record<string, string> = Object.fromEntries(Object.entries({ cmp: sp.cmp || '', a: sp.a || '', b: sp.b || '' }).filter(([, v]) => v))
  const href = (o: Record<string, string>, hash = '') => lp(lang, `/market?${new URLSearchParams({ kind, sort, ...(q ? { q } : {}), ...cmpKeep, ...o })}${hash}`)
  const pageList = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
  const movers = [...movers0].filter((r) => r.mom != null).sort((a, b) => Math.abs(b.mom!) - Math.abs(a.mom!)).slice(0, 14)

  return (
    <Shell lang={lang}>
      <div className="mk">
        <div className="mk-hero">
        <div className="container mk-head">
          <div className="mk-head-text">
            <h1>{x.title}</h1>
            <p>{x.sub}</p>
            <p style={{ marginTop: 12 }}><Link className="btn btn-gold" href={lp(lang, '/valuation')}>{lang === 'en' ? 'What is my home worth?' : 'بيتك يسوى كام؟'}</Link></p>
          </div>
        </div>
        <div className="container">
          <nav className="mk-tabs" role="tablist" aria-label={x.title}>
            {TABS.map((k) => <Link key={k} role="tab" aria-selected={k === view} className={k === view ? 'on' : ''} href={lp(lang, `/market?kind=${k}`)}>{TAB_NAMES[k][lang === 'en' ? 'en' : 'ar']}</Link>)}
          </nav>
        </div>
        </div>

        {movers.length > 0 && (view === 'sale' || view === 'rent' || view === 'valuation') && (
          <div className="mk-ticker" aria-hidden="true">
            <div className="mk-ticker-in">
              {[...movers, ...movers].map((r, i) => <span key={i}><b>{name(r)}</b> {fmtNum(r.avgSqft || r.avgPrice)} <Change v={r.mom} /></span>)}
            </div>
          </div>
        )}

        <div className="container mk-body">
          {view === 'broker' ? <TeamBrokers lang={lang} />
          : view === 'project' || view === 'developer' ? <DldList lang={lang} kind={view} sp={sp} />
          : view === 'land' || view === 'building' || view === 'unit' ? <DldStock lang={lang} kind={view} sp={sp} />
          : !allCount ? (
            <div className="mk-empty">{x.empty}</div>
          ) : (
            <>
              <MarketCompare lang={lang} kind={kind} rows={allRows} rowName={name} keep={Object.fromEntries(Object.entries({ kind, sort, q }).filter(([, v]) => v)) as Record<string, string>} sp={sp} />

              <div className="mk-tiles mk-trio">
                <div className="mk-tile big">
                  <span>{x.index} · {kind !== 'rent' ? x.perSqft : x.avgRent}</span>
                  <b dir="ltr">{fmtNum(cur?.avg)}</b>
                  <div className="mk-tile-row"><Change v={pc(cur?.avg, prev?.avg)} /> <small>{x.mom}</small> <Change v={pc(cur?.avg, yearAgo?.avg)} /> <small>{x.yoy}</small></div>
                  <AreaChart dark h={130} title={x.index} points={last12.map((p) => ({ label: monthLabel(p.month, lang), value: p.avg }))} />
                </div>
                <div className="mk-tile"><span>{x.total}</span><b dir="ltr">{fmtNum(cur?.count)}</b><Change v={pc(cur?.count, prev?.count)} />
                  <BarChart dark h={90} title={x.total} points={last12.map((p) => ({ label: monthLabel(p.month, lang), value: p.count }))} /></div>
                <div className="mk-tile"><span>{x.volume}</span><b>{fmtBig(cur?.total, lang)}</b><small>{lang === 'en' ? 'AED' : 'درهم'}</small>
                  <BarChart dark h={90} color="#38BDF8" title={x.volume} points={last12.map((p) => ({ label: monthLabel(p.month, lang), value: p.total }))} /></div>
                <div className="mk-tile"><span>{x.month}</span><b>{monthLabel(latest, lang)}</b>
                  <CompareBars dark items={[
                    { label: lang === 'en' ? 'This month' : 'الشهر ده', value: cur?.count ?? null, on: true },
                    { label: lang === 'en' ? 'Last month' : 'اللي قبله', value: prev?.count ?? null },
                    { label: lang === 'en' ? 'A year ago' : 'من سنة', value: yearAgo?.count ?? null },
                  ]} /></div>
              </div>

              <form className="mk-search" role="search" action={lp(lang, '/market')}>
                <input type="hidden" name="kind" value={kind} />
                <input type="hidden" name="sort" value={sort} />
                {Object.entries(cmpKeep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
                <input type="search" name="q" defaultValue={q} placeholder={lang === 'en' ? 'Search an area, project or unit…' : 'ابحث عن منطقة أو مشروع أو وحدة…'} aria-label={lang === 'en' ? 'Search' : 'بحث'} />
                <button type="submit" className="btn">{lang === 'en' ? 'Search' : 'بحث'}</button>
                {q && <Link className="mk-search-clear" href={lp(lang, `/market?${new URLSearchParams({ kind, sort })}`)}>{lang === 'en' ? 'Clear' : 'مسح'}</Link>}
              </form>

              {hits.length > 0 && (
                <div className="mk-hits">
                  {hits.map((h) => <Link key={h.href} href={h.href} className="mk-hit"><small>{h.tag}</small> {h.title}</Link>)}
                </div>
              )}

              <nav className="mk-sorts" aria-label={x.title}>
                {SORTS.map((s) => <Link key={s} className={`chip${s === sort ? ' on' : ''}`} aria-current={s === sort ? 'true' : undefined} href={href({ sort: s }, '#mk-board')}>{x.sorts[s]}</Link>)}
              </nav>

              <div className="mk-table" id="mk-board" role="table" aria-label={x.title}>
                <div className="mk-tr mk-th" role="row">
                  <span role="columnheader">{x.area}</span>
                  <span role="columnheader">{kind !== 'rent' ? x.perSqft : x.avgRent}</span>
                  <span role="columnheader">{x.mom}</span>
                  <span role="columnheader" className="hide-s">{x.yoy}</span>
                  <span role="columnheader" className="hide-s">{x.deals}</span>
                  <span role="columnheader" className="hide-s">{x.yield}</span>
                  <span role="columnheader" className="hide-s">{x.trend}</span>
                </div>
                {!rows.length && <div className="mk-tr"><span role="cell">{lang === 'en' ? `No area matches “${q}”.` : `مفيش منطقة باسم «${q}».`}</span></div>}
                {pageRows.map((r) => {
                  const a = r.areaId ? areaById.get(r.areaId) : undefined
                  return (
                    <div className="mk-tr" role="row" key={r.areaKey}>
                      <span role="cell" className="mk-name">{a ? <Link href={lp(lang, `/areas/${a.slug}`)}>{a.name}</Link> : name(r)}</span>
                      <span role="cell" dir="ltr" className="mk-num">{fmtNum(kind !== 'rent' ? r.avgSqft || r.avgPrice : r.avgPrice)}</span>
                      <span role="cell"><Change v={r.mom} /></span>
                      <span role="cell" className="hide-s"><Change v={r.yoy} /></span>
                      <span role="cell" className="hide-s mk-num" dir="ltr">{fmtNum(r.count)}</span>
                      <span role="cell" className="hide-s mk-num" dir="ltr">{r.yieldPct != null ? `${r.yieldPct}%` : '—'}</span>
                      <span role="cell" className="hide-s"><Spark values={r.series} /></span>
                    </div>
                  )
                })}
              </div>
              {pages > 1 && (
                <nav className="mk-pager" aria-label={lang === 'en' ? 'Pages' : 'الصفحات'}>
                  {page > 1 && <Link href={href({ page: String(page - 1) }, '#mk-board')} aria-label={lang === 'en' ? 'Previous' : 'السابق'}>‹</Link>}
                  {pageList.map((n, k) => (
                    <span key={n} className="mk-pager-n">
                      {k > 0 && n - pageList[k - 1] > 1 && <i>…</i>}
                      <Link href={href({ page: String(n) }, '#mk-board')} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined}>{n}</Link>
                    </span>
                  ))}
                  {page < pages && <Link href={href({ page: String(page + 1) }, '#mk-board')} aria-label={lang === 'en' ? 'Next' : 'التالي'}>›</Link>}
                </nav>
              )}

            </>
          )}
          {view !== 'broker' && <p className="mk-src">{x.source}</p>}
        </div>
      </div>
    </Shell>
  )
}
