import Link from 'next/link'
import { cachedFind } from '@/lib/payload'
import { lp, type Lang } from '@/lib/i18n'
import { propertyTypeOptions } from '@/lib/options'
import type { MarketRow } from '@/lib/market'
import { NO_MATCH } from '@/lib/fold'
import { Change, Spark, fmtNum } from './MarketBits'
import { SearchSelect } from '@/components/site/SearchSelect'

/**
 * «قارن» on the market page: the visitor picks what to compare (two areas, two projects or two units)
 * and sees them side by side. Plain GET form, so it works without JavaScript and the link can be shared.
 */
type Kind = 'area' | 'project' | 'unit'
type Opt = { value: string; label: string }
type Cell = React.ReactNode

const TX = {
  ar: { title: 'قارن', area: 'منطقتين', project: 'مشروعين', unit: 'وحدتين', pick: 'اختار', go: 'قارن', clear: 'إلغاء المقارنة', none: 'اختار اتنين عشان تشوف المقارنة.',
    perSqft: 'درهم/قدم²', avgRent: 'متوسط الإيجار السنوي', mom: 'التغيّر الشهري', yoy: 'التغيّر السنوي', deals: 'صفقات آخر شهر', yield: 'العائد الإيجاري', trend: 'آخر 12 شهر',
    price: 'السعر', from: 'يبدأ من', status: 'الحالة', handover: 'التسليم', done: 'نسبة الإنجاز', beds: 'الغرف', areaL: 'المنطقة', dev: 'المطوّر', type: 'النوع', size: 'المساحة (قدم²)', baths: 'الحمامات', purpose: 'بيع / إيجار', sqftPrice: 'سعر القدم', open: 'افتح الصفحة', sale: 'بيع', rent: 'إيجار', studio: 'استوديو',
    st: { offplan: 'على الخارطة', ready: 'جاهز للسكن', upcoming: 'قيد الإطلاق', rent: 'للإيجار' } as Record<string, string> },
  en: { title: 'Compare', area: 'Two areas', project: 'Two projects', unit: 'Two units', pick: 'Choose', go: 'Compare', clear: 'Clear', none: 'Pick two to see them side by side.',
    perSqft: 'AED/sqft', avgRent: 'Average annual rent', mom: 'Monthly change', yoy: 'Yearly change', deals: 'Deals last month', yield: 'Rental yield', trend: 'Last 12 months',
    price: 'Price', from: 'From', status: 'Status', handover: 'Handover', done: 'Completion', beds: 'Bedrooms', areaL: 'Area', dev: 'Developer', type: 'Type', size: 'Size (sqft)', baths: 'Bathrooms', purpose: 'Sale / rent', sqftPrice: 'Price per sqft', open: 'Open page', sale: 'Sale', rent: 'Rent', studio: 'Studio',
    st: { offplan: 'Off-plan', ready: 'Ready', upcoming: 'Upcoming', rent: 'For rent' } as Record<string, string> },
}

const nm = (v: unknown) => (v && typeof v === 'object' ? String((v as { name?: string }).name || '') : '')

export async function MarketCompare({ lang, kind, rows, rowName, keep, sp }: {
  lang: Lang; kind: 'sale' | 'rent' | 'valuation'; rows: MarketRow[]; rowName: (r: MarketRow) => string
  keep: Record<string, string>; sp: Record<string, string | undefined>
}) {
  const x = TX[lang === 'en' ? 'en' : 'ar']
  const cmp: Kind = sp.cmp === 'project' || sp.cmp === 'unit' ? sp.cmp : 'area'
  const a = String(sp.a || ''), b = String(sp.b || '')
  const live = { _status: { equals: 'published' } }
  const typeName = (v?: string | null) => { const o = propertyTypeOptions.find((t) => t.value === v); return o ? o.label[lang === 'en' ? 'en' : 'ar'] : '—' }
  const beds = (n?: number | null) => (n == null ? '—' : n === 0 ? x.studio : String(n))

  let opts: Opt[] = []
  let cols: { label: string; href?: string; cells: Cell[] }[] = []
  let labels: string[] = []

  if (cmp === 'area') {
    opts = rows.map((r) => ({ value: r.areaKey, label: rowName(r) })).sort((p, q) => p.label.localeCompare(q.label, lang))
    labels = [kind !== 'rent' ? x.perSqft : x.avgRent, x.mom, x.yoy, x.deals, x.yield, x.trend]
    cols = [a, b].map((k) => rows.find((r) => r.areaKey === k)).filter((r): r is MarketRow => Boolean(r)).map((r) => ({
      label: rowName(r),
      cells: [<b key="v" dir="ltr">{fmtNum(kind !== 'rent' ? r.avgSqft || r.avgPrice : r.avgPrice)}</b>, <Change key="m" v={r.mom} />, <Change key="y" v={r.yoy} />, <span key="d" dir="ltr">{fmtNum(r.count)}</span>, <span key="yl" dir="ltr">{r.yieldPct != null ? `${r.yieldPct}%` : '—'}</span>, <Spark key="s" values={r.series} />],
    }))
  } else if (cmp === 'project') {
    const res = await cachedFind({ collection: 'projects', limit: 300, depth: 1, locale: lang, sort: 'title', where: live as never })
    const docs = res.docs as unknown as Record<string, unknown>[]
    opts = docs.map((d) => ({ value: String(d.slug), label: String(d.title) }))
    labels = [x.from, x.status, x.handover, x.done, x.beds, x.areaL, x.dev]
    cols = [a, b].map((k) => docs.find((d) => d.slug === k)).filter(Boolean).map((d) => {
      const p = d as Record<string, unknown>
      const bmin = p.bedroomsMin as number | null, bmax = p.bedroomsMax as number | null
      return {
        label: String(p.title), href: lp(lang, `/projects/${p.slug}`),
        cells: [<b key="p" dir="ltr">{p.startingPrice ? fmtNum(p.startingPrice as number) : '—'}</b>, x.st[String(p.status)] || '—', String(p.handover || '—'), p.completionPercent != null ? `${p.completionPercent}%` : '—',
          bmin == null && bmax == null ? '—' : bmin != null && bmax != null && bmin !== bmax ? `${beds(bmin)} – ${beds(bmax)}` : beds(bmin ?? bmax), nm(p.area) || '—', nm(p.developer) || '—'],
      }
    })
  } else {
    const res = await cachedFind({ collection: 'properties', limit: 300, depth: 1, locale: lang, sort: 'title', where: live as never })
    const docs = res.docs as unknown as Record<string, unknown>[]
    opts = docs.map((d) => ({ value: String(d.slug), label: String(d.title) }))
    labels = [x.price, x.sqftPrice, x.purpose, x.type, x.size, x.beds, x.baths, x.areaL]
    cols = [a, b].map((k) => docs.find((d) => d.slug === k)).filter(Boolean).map((d) => {
      const p = d as Record<string, unknown>
      const price = p.price as number | null, size = p.size as number | null
      return {
        label: String(p.title), href: lp(lang, `/properties/${p.slug}`),
        cells: [<b key="p" dir="ltr">{price ? fmtNum(price) : '—'}</b>, <span key="s" dir="ltr">{price && size ? fmtNum(Math.round(price / size)) : '—'}</span>, p.purpose === 'rent' ? x.rent : x.sale, typeName(p.type as string), <span key="z" dir="ltr">{size ? fmtNum(size) : '—'}</span>, beds(p.bedrooms as number | null), p.bathrooms != null ? String(p.bathrooms) : '—', nm(p.area) || '—'],
      }
    })
  }

  const base = (o: Record<string, string>) => lp(lang, `/market?${new URLSearchParams({ ...keep, ...o })}#mk-compare`)
  return (
    <section className="mk-cmp" id="mk-compare" aria-label={x.title}>
      <div className="mk-cmp-head">
        <h2>{x.title}</h2>
        <div className="mk-seg small" role="tablist" aria-label={x.title}>
          {(['area', 'project', 'unit'] as const).map((k) => <Link key={k} role="tab" aria-selected={k === cmp} className={k === cmp ? 'on' : ''} href={base({ cmp: k })}>{x[k]}</Link>)}
        </div>
      </div>
      <form className="mk-cmp-form" action={`${lp(lang, '/market')}#mk-compare`}>
        {Object.entries(keep).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <input type="hidden" name="cmp" value={cmp} />
        {(['a', 'b'] as const).map((n, i) => (
          <SearchSelect none={NO_MATCH[lang === 'en' ? 'en' : 'ar']} key={`${cmp}-${n}`} id={`cmp-${n}`} className="input mk-cmp-sel" name={n} label={`${x.pick}…`} defaultValue={i ? b : a} options={opts.map((o) => ({ v: o.value, l: o.label }))} />
        ))}
        <button type="submit" className="btn">{x.go}</button>
      </form>
      {cols.length === 2 ? (
        <div className="mk-cmp-table" role="table">
          <div className="mk-cmp-row mk-cmp-th" role="row">
            <span role="columnheader" />
            {cols.map((c, i) => <span key={i} role="columnheader">{c.href ? <Link href={c.href}>{c.label}</Link> : c.label}</span>)}
          </div>
          {labels.map((l, r) => (
            <div key={l} className="mk-cmp-row" role="row">
              <span role="rowheader">{l}</span>
              {cols.map((c, i) => <span key={i} role="cell">{c.cells[r]}</span>)}
            </div>
          ))}
          <Link className="mk-cmp-clear" href={base({ cmp })}>{x.clear}</Link>
        </div>
      ) : <p className="mk-cmp-none">{x.none}</p>}
    </section>
  )
}
