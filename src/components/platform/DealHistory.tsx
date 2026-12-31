import Link from 'next/link'
import { cachedFind } from '@/lib/payload'
import { lp, type Lang } from '@/lib/i18n'
import { formatNumber, formatPrice } from '@/lib/fmt'
import { homeKeys, homeLabel, sqftLine, sumUp, type Deal, type MonthStat } from '@/lib/dealHistory'
import { PriceSpark } from './PriceSpark'

type Row = { key: string; kind: 'sale' | 'rent'; months?: Record<string, MonthStat> | null; deals?: Deal[] | null; lastMonth?: string | null; areaKey?: string | null }

const T = {
  ar: {
    title: 'سجل البيع والإيجار', areaTitle: 'الأسعار حسب نوع الوحدة', perSqft: 'متوسط سعر القدم (آخر 12 شهر)', deals: 'صفقات بيع (آخر 12 شهر)', price: 'متوسط سعر البيع', rent: 'متوسط الإيجار السنوي',
    recent: 'آخر الصفقات المسجلة', th: ['التاريخ', 'الوحدة', 'المساحة', 'السعر', 'سعر القدم', 'الحالة'], homeTh: ['الوحدة', 'صفقات البيع', 'متوسط السعر', 'سعر القدم', 'الإيجار السنوي'],
    off: 'على الخارطة', ready: 'جاهز', more: (n: number) => `عرض ${n} صفقة كمان`, line: 'سعر القدم شهر بشهر', sqft: 'قدم²',
    source: (m: string) => `المصدر: دائرة الأراضي والأملاك في دبي (بيانات مفتوحة) · آخر شهر: ${m}. الأرقام متوسطات وممكن تختلف عن سعر وحدة معينة.`,
    value: 'اعرف بيتك يسوى كام',
  },
  en: {
    title: 'Sales & rent history', areaTitle: 'Prices by home type', perSqft: 'Median price per sqft (12 months)', deals: 'Sales (12 months)', price: 'Median sale price', rent: 'Median annual rent',
    recent: 'Latest registered deals', th: ['Date', 'Home', 'Size', 'Price', 'Per sqft', 'Status'], homeTh: ['Home', 'Sales', 'Median price', 'Per sqft', 'Annual rent'],
    off: 'Off-plan', ready: 'Ready', more: (n: number) => `Show ${n} more deals`, line: 'Price per sqft, month by month', sqft: 'sqft',
    source: (m: string) => `Source: Dubai Land Department open data · latest month: ${m}. Figures are medians and can differ from a given unit.`,
    value: 'What is my home worth?',
  },
}

async function rows(where: Record<string, unknown>) {
  const r = await cachedFind({ collection: 'deal-history' as never, where: where as never, limit: 2, depth: 0 })
  const docs = r.docs as unknown as Row[]
  return { sale: docs.find((d) => d.kind === 'sale'), rent: docs.find((d) => d.kind === 'rent') }
}

function HomeTable({ sale, rent, lang }: { sale?: Row; rent?: Row; lang: Lang }) {
  const x = T[lang]
  const keys = [...new Set([...homeKeys(sale?.months), ...homeKeys(rent?.months)])]
  const list = keys.map((k) => ({ k, s: sumUp(sale?.months, 12, k), r: sumUp(rent?.months, 12, k) })).filter((v) => v.s.deals >= 2 || v.r.deals >= 2)
  if (!list.length) return null
  return (
    <div style={{ overflowX: 'auto' }}>
      <table className="table">
        <thead><tr>{x.homeTh.map((h) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>
          {list.map(({ k, s, r }) => (
            <tr key={k}>
              <td>{homeLabel(k, lang)}</td>
              <td dir="ltr">{s.deals ? formatNumber(s.deals) : '—'}</td>
              <td>{s.deals >= 2 && s.price ? formatPrice(s.price, lang) : '—'}</td>
              <td dir="ltr">{s.deals >= 2 && s.sqft ? formatNumber(s.sqft) : '—'}</td>
              <td>{r.deals >= 2 && r.price ? formatPrice(r.price, lang) : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** Project page: figures, prices by home type, latest deals and the price-per-sqft line. Shows nothing until the DLD files are uploaded. */
export async function ProjectDeals({ projectId, lang }: { projectId: number; lang: Lang }) {
  const { sale, rent } = await rows({ and: [{ scope: { equals: 'project' } }, { project: { equals: projectId } }] })
  if (!sale && !rent) return null
  const x = T[lang]
  const s = sumUp(sale?.months)
  const r = sumUp(rent?.months)
  const deals = sale?.deals || []
  const line = sqftLine(sale?.months)
  const last = [sale?.lastMonth, rent?.lastMonth].filter(Boolean).sort().pop() || ''
  const q = new URLSearchParams({ area: sale?.areaKey || rent?.areaKey || '', project: sale?.key || rent?.key || '' })
  const dealRow = (d: Deal, i: number) => (
    <tr key={i}>
      <td dir="ltr">{d[0]}</td>
      <td>{homeLabel(d[1], lang)}</td>
      <td>{d[2] ? `${formatNumber(d[2])} ${x.sqft}` : '—'}</td>
      <td>{formatPrice(d[3], lang)}</td>
      <td dir="ltr">{d[2] ? formatNumber(Math.round(d[3] / d[2])) : '—'}</td>
      <td>{d[4] ? x.off : x.ready}</td>
    </tr>
  )
  return (
    <section id="deals" className="p-sec">
      <h2>{x.title}</h2>
      <div className="facts">
        {s.sqft != null && <div><small>{x.perSqft}</small><b dir="ltr">{formatNumber(s.sqft)}</b></div>}
        {s.deals > 0 && <div><small>{x.deals}</small><b dir="ltr">{formatNumber(s.deals)}</b></div>}
        {s.price != null && <div><small>{x.price}</small><b>{formatPrice(s.price, lang)}</b></div>}
        {r.price != null && r.deals >= 2 && <div><small>{x.rent}</small><b>{formatPrice(r.price, lang)}</b></div>}
      </div>
      <HomeTable sale={sale} rent={rent} lang={lang} />
      {deals.length > 0 && (
        <>
          <h3 style={{ margin: '22px 0 10px' }}>{x.recent}</h3>
          <div style={{ overflowX: 'auto' }}>
            <table className="table">
              <thead><tr>{x.th.map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{deals.slice(0, 8).map(dealRow)}</tbody>
            </table>
          </div>
          {deals.length > 8 && (
            <details className="pf-more">
              <summary>{x.more(deals.length - 8)}</summary>
              <div style={{ overflowX: 'auto' }}><table className="table"><tbody>{deals.slice(8).map(dealRow)}</tbody></table></div>
            </details>
          )}
        </>
      )}
      {line.length > 2 && <div style={{ marginTop: 16, maxWidth: 420 }}><PriceSpark points={line} label={x.line} /></div>}
      <p className="pf-source">{x.source(last)}</p>
      <p><Link className="btn btn-dark" href={lp(lang, `/valuation?${q}`)}>{x.value}</Link></p>
    </section>
  )
}

/** Area page: prices by home type over the last 12 months. */
export async function AreaDeals({ areaId, lang }: { areaId: number; lang: Lang }) {
  const { sale, rent } = await rows({ and: [{ scope: { equals: 'area' } }, { area: { equals: areaId } }] })
  if (!sale && !rent) return null
  const x = T[lang]
  const table = <HomeTable sale={sale} rent={rent} lang={lang} />
  const last = [sale?.lastMonth, rent?.lastMonth].filter(Boolean).sort().pop() || ''
  return (
    <section className="pf-sec">
      <div className="pf-sec-head"><h2 className="h3">{x.areaTitle}</h2><Link href={lp(lang, `/valuation?area=${encodeURIComponent(sale?.key || rent?.key || '')}`)} className="chip">{x.value}</Link></div>
      {table}
      <p className="pf-source">{x.source(last)}</p>
    </section>
  )
}
