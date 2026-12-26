import Link from 'next/link'
import { unstable_cache } from 'next/cache'
import { cachedFind, getPayloadClient, getSettings, SITE_TAG } from '@/lib/payload'
import { mediaUrl } from '@/lib/format'
import { foldSearch } from '@/lib/fold'
import { findDldRows, type DldDoc } from '@/lib/dldRecords'
import { lp, type Lang } from '@/lib/i18n'
import { fmtNum } from './MarketBits'

/** Market page tabs for the DLD lists (projects, developers) and area stock (lands, buildings, units). */
const PER = 10
type SP = Record<string, string | undefined>
const date = (v?: string) => { const m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/) || String(v || '').match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/); if (!m) return v || '—'; return m[1].length === 4 ? `${m[3]}/${m[2]}/${m[1]}` : `${m[1].padStart(2, '0')}/${m[2].padStart(2, '0')}/${m[3]}` }

const L = {
  ar: { search: 'ابحث بالاسم…', go: 'بحث', none: 'ستتوفر البيانات قريبًا.', noMatch: 'مفيش نتيجة.', count: (n: number) => `${fmtNum(n)} نتيجة`,
    project: ['المشروع', 'المطوّر', 'المنطقة', 'الحالة', 'الإنجاز', 'الوحدات', 'التسليم المتوقع'], developer: ['المطوّر', 'الشكل القانوني', 'رقم الرخصة', 'مسجّل من'],
    stock: ['المنطقة', 'العدد', 'تملّك حر', 'أكثر الأنواع'] },
  en: { search: 'Search by name…', go: 'Search', none: 'Data will be available soon.', noMatch: 'No results.', count: (n: number) => `${fmtNum(n)} results`,
    project: ['Project', 'Developer', 'Area', 'Status', 'Completion', 'Units', 'Expected handover'], developer: ['Developer', 'Legal status', 'Licence no.', 'Registered'],
    stock: ['Area', 'Count', 'Freehold', 'Main types'] },
}

/** The DLD files give the project status in English capitals, in the Arabic file too. */
const STATUS: Record<string, { ar: string; en: string }> = {
  ACTIVE: { ar: 'نشط', en: 'Active' }, PENDING: { ar: 'قيد الانتظار', en: 'Pending' }, FINISHED: { ar: 'مكتمل', en: 'Completed' }, COMPLETED: { ar: 'مكتمل', en: 'Completed' }, CANCELLED: { ar: 'ملغي', en: 'Cancelled' },
}
const statusName = (s: string, lang: Lang) => STATUS[s.trim().toUpperCase()]?.[lang === 'en' ? 'en' : 'ar'] || s
/** Homes in a project: flats and villas are counted in separate columns. */
const homes = (p?: Record<string, string> | null) => (Number(p?.units) || 0) + (Number(p?.villas) || 0)

function Pager({ lang, page, pages, href }: { lang: Lang; page: number; pages: number; href: (p: number) => string }) {
  if (pages <= 1) return null
  const list = Array.from({ length: pages }, (_, i) => i + 1).filter((n) => n === 1 || n === pages || Math.abs(n - page) <= 1)
  return (
    <nav className="mk-pager" aria-label={lang === 'en' ? 'Pages' : 'الصفحات'}>
      {page > 1 && <Link href={href(page - 1)} aria-label={lang === 'en' ? 'Previous' : 'السابق'}>‹</Link>}
      {list.map((n, k) => (
        <span key={n} className="mk-pager-n">
          {k > 0 && n - list[k - 1] > 1 && <i>…</i>}
          <Link href={href(n)} className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link href={href(page + 1)} aria-label={lang === 'en' ? 'Next' : 'التالي'}>›</Link>}
    </nav>
  )
}

function SearchForm({ lang, kind, q }: { lang: Lang; kind: string; q: string }) {
  const x = L[lang === 'en' ? 'en' : 'ar']
  return (
    <form className="mk-search" role="search" action={lp(lang, '/market')}>
      <input type="hidden" name="kind" value={kind} />
      <input type="search" name="q" defaultValue={q} placeholder={x.search} aria-label={x.go} />
      <button type="submit" className="btn">{x.go}</button>
      {q && <Link className="mk-search-clear" href={lp(lang, `/market?kind=${kind}`)}>{lang === 'en' ? 'Clear' : 'مسح'}</Link>}
    </form>
  )
}

export async function DldList({ lang, kind, sp }: { lang: Lang; kind: 'project' | 'developer'; sp: SP }) {
  const x = L[lang === 'en' ? 'en' : 'ar']
  const q = String(sp.q || '').trim().slice(0, 60)
  const asked = Math.min(100000, Math.max(1, Number(sp.page) || 1))
  const { docs: rows, total, page, any } = await unstable_cache(
    async () => findDldRows(await getPayloadClient(), { dataset: kind, lang, q, page: asked, per: PER }),
    ['dld-list', lang, kind, foldSearch(q), String(asked)],
    { tags: [SITE_TAG], revalidate: 600 },
  )()
  const pages = Math.max(1, Math.ceil(total / PER))
  const nm = (d: DldDoc) => (lang === 'en' ? d.nameEn || d.nameAr : d.nameAr || d.nameEn) || d.number
  const tx = (d: DldDoc, k: string) => (lang === 'en' ? d.text?.en?.[k] || d.text?.ar?.[k] : d.text?.ar?.[k] || d.text?.en?.[k]) || '—'
  const heads = x[kind]
  const cells = (d: DldDoc): React.ReactNode[] =>
    kind === 'project' ? [<b key="n">{nm(d)}</b>, tx(d, 'developer'), tx(d, 'area'), statusName(tx(d, 'status'), lang), d.plain?.percent ? <span key="p" className="mk-bar"><i style={{ width: `${Math.min(100, Number(d.plain.percent) || 0)}%` }} /><em dir="ltr">{Math.round(Number(d.plain.percent) || 0)}%</em></span> : '—', <span key="u" dir="ltr">{homes(d.plain) ? fmtNum(homes(d.plain)) : '—'}</span>, <span key="e" dir="ltr">{date(d.plain?.end || d.plain?.completion)}</span>]
      : [<b key="n">{nm(d)}</b>, tx(d, 'legalStatus'), <span key="l" dir="ltr">{d.plain?.licenseNumber || '—'}</span>, <span key="r" dir="ltr">{date(d.plain?.registered)}</span>]
  const href = (p: number) => lp(lang, `/market?${new URLSearchParams({ kind, ...(q ? { q } : {}), page: String(p) })}#mk-board`)
  return (
    <>
      <SearchForm lang={lang} kind={kind} q={q} />
      {!any ? <div className="mk-empty">{x.none}</div> : (
        <>
          <p className="mk-count">{x.count(total)}</p>
          <div className={`mk-table mk-list mk-list-${kind}`} id="mk-board" role="table">
            <div className="mk-tr mk-th" role="row">{heads.map((h, i) => <span key={h} role="columnheader" className={i > 1 ? 'hide-s' : ''}>{h}</span>)}</div>
            {!rows.length && <div className="mk-tr"><span role="cell">{x.noMatch}</span></div>}
            {rows.map((d) => <div key={d.number} className="mk-tr" role="row">{cells(d).map((c, i) => <span key={i} role="cell" className={i > 1 ? 'hide-s' : ''}>{c}</span>)}</div>)}
          </div>
          <Pager lang={lang} page={page} pages={pages} href={href} />
        </>
      )}
    </>
  )
}

export async function DldStock({ lang, kind, sp }: { lang: Lang; kind: 'land' | 'building' | 'unit'; sp: SP }) {
  const x = L[lang === 'en' ? 'en' : 'ar']
  const q = String(sp.q || '').trim().slice(0, 60)
  const [res, areas] = await Promise.all([
    cachedFind({ collection: 'market-stock' as never, where: { kind: { equals: kind } } as never, limit: 0, pagination: false, depth: 0 }),
    cachedFind({ collection: 'areas', limit: 500, depth: 0, locale: lang, select: { name: true, slug: true } as never }),
  ])
  const byId = new Map((areas.docs as unknown as { id: number; name: string; slug: string }[]).map((a) => [a.id, a]))
  type Doc = { areaKey: string; nameAr?: string; nameEn?: string; area?: number | null; count: number; freehold?: number; subs?: { ar?: Record<string, number>; en?: Record<string, number> } }
  let docs = (res.docs as unknown as Doc[]).sort((a, b) => b.count - a.count)
  const nm = (d: Doc) => (d.area && byId.get(d.area)?.name) || (lang === 'en' ? d.nameEn || d.nameAr : d.nameAr || d.nameEn) || d.areaKey
  if (q) { const f = foldSearch(q); docs = docs.filter((d) => foldSearch(`${nm(d)} ${d.nameAr || ''} ${d.nameEn || ''}`).includes(f)) }
  const total = docs.reduce((t, d) => t + d.count, 0)
  const pages = Math.max(1, Math.ceil(docs.length / PER))
  const page = Math.min(pages, Math.max(1, Number(sp.page) || 1))
  const rows = docs.slice((page - 1) * PER, page * PER)
  const subs = (d: Doc) => Object.entries((lang === 'en' ? d.subs?.en || d.subs?.ar : d.subs?.ar || d.subs?.en) || {}).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} (${fmtNum(n)})`).join(' · ') || '—'
  const href = (p: number) => lp(lang, `/market?${new URLSearchParams({ kind, ...(q ? { q } : {}), page: String(p) })}#mk-board`)
  return (
    <>
      <SearchForm lang={lang} kind={kind} q={q} />
      {!res.docs.length ? <div className="mk-empty">{x.none}</div> : (
        <>
          <p className="mk-count">{x.count(docs.length)} · {lang === 'en' ? 'total' : 'الإجمالي'} <b dir="ltr">{fmtNum(total)}</b></p>
          <div className="mk-table mk-list mk-list-stock" id="mk-board" role="table">
            <div className="mk-tr mk-th" role="row">{x.stock.map((h, i) => <span key={h} role="columnheader" className={i > 1 ? 'hide-s' : ''}>{h}</span>)}</div>
            {!rows.length && <div className="mk-tr"><span role="cell">{x.noMatch}</span></div>}
            {rows.map((d) => {
              const a = d.area ? byId.get(d.area) : undefined
              return (
                <div key={d.areaKey} className="mk-tr" role="row">
                  <span role="cell" className="mk-name">{a ? <Link href={lp(lang, `/areas/${a.slug}`)}>{a.name}</Link> : nm(d)}</span>
                  <span role="cell" className="mk-num" dir="ltr">{fmtNum(d.count)}</span>
                  <span role="cell" className="hide-s mk-num" dir="ltr">{d.freehold ? `${Math.round((d.freehold / d.count) * 100)}%` : '—'}</span>
                  <span role="cell" className="hide-s mk-subs">{subs(d)}</span>
                </div>
              )
            })}
          </div>
          <Pager lang={lang} page={page} pages={pages} href={href} />
        </>
      )}
    </>
  )
}

/** «وسطاء»: only our own team, typed in by hand in the site settings. */
export async function TeamBrokers({ lang }: { lang: Lang }) {
  const team = ((await getSettings(lang)).team ?? []).filter((m) => m.name)
  if (!team.length) return <div className="mk-empty">{L[lang === 'en' ? 'en' : 'ar'].none}</div>
  return (
    <div className="mk-team">
      {team.map((m) => {
        const img = mediaUrl(m.photo as never, 'card')
        return (
          <figure key={m.id}>
            {img ? <img src={img} alt={m.name} loading="lazy" /> : <span className="mk-team-av">{m.name.trim().charAt(0)}</span>}
            <figcaption><b>{m.name}</b>{m.role && <small>{m.role}</small>}{m.brn && <small><bdi dir="ltr">BRN {m.brn}</bdi></small>}</figcaption>
          </figure>
        )
      })}
    </div>
  )
}
