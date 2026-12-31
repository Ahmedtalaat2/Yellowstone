'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { formatNumber, formatPrice } from '@/lib/fmt'
import { FormSelect, type FOpt } from '../site/FormSelect'
import { SearchSelect } from '../site/SearchSelect'

type Result = { ok: boolean; error?: string; level: string; value: number | null; low: number | null; high: number | null; perSqft: number | null; deals: number; from: string; to: string; rent: number | null; yield: number | null; basis: string }

const T = {
  ar: {
    area: 'المنطقة', project: 'المشروع أو البرج (اختياري)', any: 'أي مشروع في المنطقة', home: 'النوع', flat: 'شقة', villa: 'فيلا / تاون هاوس', rooms: 'الغرف',
    roomOpts: ['استوديو', 'غرفة', 'غرفتين', '3 غرف', '4 غرف', '5 أو أكتر'], size: 'المساحة', sqft: 'قدم²', sqm: 'م²', go: 'احسب', busy: '…',
    needArea: 'اختار المنطقة الأول.', badSize: 'اكتب المساحة صح.', few: 'مفيش صفقات كفاية في المنطقة دي نحسب منها. جرّب منطقة قريبة أو اسأل فريقنا.', net: 'حصلت مشكلة في الاتصال، جرّب تاني.',
    worth: 'القيمة التقريبية', range: 'غالباً بين', perSqft: 'متوسط سعر القدم', rent: 'الإيجار السنوي المتوقع', yield: 'العائد الإجمالي',
    basis: (b: string, n: number, f: string, t: string, lvl: string) => `محسوبة من ${formatNumber(n)} صفقة بيع مسجلة ${lvl.startsWith('project') ? 'في' : 'في منطقة'} ${b} (${f} إلى ${t}).`,
    note: 'ده تقدير من صفقات دائرة الأراضي والأملاك، مش تقييم معتمد. السعر الحقيقي بيتأثر بالدور والإطلالة والتشطيب.', book: 'احجز استشارة مجانية مع بروكر', loading: 'جاري التحميل…',
  },
  en: {
    area: 'Area', project: 'Project or tower (optional)', any: 'Any project in the area', home: 'Type', flat: 'Apartment', villa: 'Villa / townhouse', rooms: 'Bedrooms',
    roomOpts: ['Studio', '1 bed', '2 beds', '3 beds', '4 beds', '5 or more'], size: 'Size', sqft: 'sqft', sqm: 'm²', go: 'Estimate', busy: '…',
    needArea: 'Pick the area first.', badSize: 'Type a valid size.', few: 'Not enough deals in this area to estimate. Try a nearby area or ask our team.', net: 'Connection problem, try again.',
    worth: 'Estimated value', range: 'Most likely between', perSqft: 'Median price per sqft', rent: 'Expected annual rent', yield: 'Gross yield',
    basis: (b: string, n: number, f: string, t: string) => `Based on ${formatNumber(n)} registered sales in ${b} (${f} to ${t}).`,
    note: 'An estimate from Dubai Land Department deals, not a certified valuation. Floor, view and finish change the real price.', book: 'Book a free consultation with a broker', loading: 'Loading…',
  },
}

/** «بيتك يسوى كام»: area, optional project, type, bedrooms, size → value range and rent from the official deals. */
export function ValuationForm({ areas, area0 = '', project0 = '' }: { areas: FOpt[]; area0?: string; project0?: string }) {
  const lang = useLang()
  const x = T[lang]
  const [area, setArea] = useState(area0)
  const [project, setProject] = useState(project0)
  const [projects, setProjects] = useState<FOpt[] | null>(null)
  const [home, setHome] = useState('f')
  const [rooms, setRooms] = useState('')
  const [size, setSize] = useState('')
  const [unit, setUnit] = useState<'sqft' | 'sqm'>('sqft')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [res, setRes] = useState<Result | null>(null)

  useEffect(() => {
    setProjects(null)
    if (!area) return
    let live = true
    fetch(`/api/deal-history/options?lang=${lang}&area=${encodeURIComponent(area)}`).then((r) => r.json()).then((d) => { if (live) setProjects((d.list || []).map((p: { key: string; name: string }) => ({ v: p.key, l: p.name }))) }).catch(() => live && setProjects([]))
    return () => { live = false }
  }, [area, lang])

  const go = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(''); setRes(null)
    if (!area) return setErr(x.needArea)
    const n = Number(size.replace(/[, ]/g, ''))
    if (size && !(n > 0)) return setErr(x.badSize)
    const sqft = size ? Math.round(unit === 'sqm' ? n * 10.7639 : n) : 0
    setBusy(true)
    try {
      const q = new URLSearchParams({ lang, area, project, home, rooms, sqft: String(sqft || '') })
      const r = await fetch(`/api/deal-history/estimate?${q}`)
      const d = (await r.json().catch(() => ({}))) as Result
      if (r.status === 400 && d.error === 'size') setErr(x.badSize)
      else if (!r.ok) setErr(x.net)
      else if (!d.ok) setErr(x.few)
      else setRes(d)
    } catch { setErr(x.net) }
    setBusy(false)
  }

  return (
    <div className="pf-val">
      <form onSubmit={go} className="form-grid" noValidate>
        <SearchSelect className="input full" name="area" label={x.area} none={x.area} options={areas} defaultValue={area0} onChange={(v) => { setArea(v); setProject(''); setRes(null) }} />
        {area && (projects ? (projects.length > 0 && <SearchSelect key={area} className="input full" name="project" label={x.project} none={x.any} options={projects} defaultValue={project0 && area === area0 ? project0 : ''} onChange={(v) => { setProject(v); setRes(null) }} />) : <p className="muted full">{x.loading}</p>)}
        <FormSelect className="input" name="home" label={x.home} defaultValue="f" options={[{ v: 'f', l: x.flat }, { v: 'v', l: x.villa }]} onChange={setHome} />
        <FormSelect className="input" name="rooms" label={x.rooms} options={x.roomOpts.map((l, i) => ({ v: String(i), l }))} onChange={setRooms} />
        <div className="pf-val-size full">
          <input className="input ltr" inputMode="decimal" placeholder={x.size} aria-label={x.size} value={size} onChange={(e) => setSize(e.target.value)} />
          <div className="pf-val-unit" role="group" aria-label={x.size}>
            {(['sqft', 'sqm'] as const).map((u) => <button key={u} type="button" className={unit === u ? 'on' : ''} aria-pressed={unit === u} onClick={() => setUnit(u)}>{x[u]}</button>)}
          </div>
        </div>
        {err && <p className="pf-err full" role="alert">{err}</p>}
        <button className="btn btn-dark btn-block full" type="submit" disabled={busy}>{busy ? x.busy : x.go}</button>
      </form>

      {res && res.value != null && (
        <div className="pf-val-res" aria-live="polite">
          <small>{x.worth}</small>
          <b className="pf-val-big">{formatPrice(res.value, lang)}</b>
          {res.low != null && res.high != null && <p>{x.range} <b>{formatPrice(res.low, lang)}</b> – <b>{formatPrice(res.high, lang)}</b></p>}
          <div className="facts">
            {res.perSqft != null && <div><small>{x.perSqft}</small><b dir="ltr">{formatNumber(res.perSqft)}</b></div>}
            {res.rent != null && <div><small>{x.rent}</small><b>{formatPrice(res.rent, lang)}</b></div>}
            {res.yield != null && <div><small>{x.yield}</small><b dir="ltr">{res.yield}%</b></div>}
          </div>
          <p className="pf-source">{x.basis(res.basis, res.deals, res.from, res.to, res.level)} {x.note}</p>
          <Link className="btn btn-gold" href={lp(lang, '/book')}>{x.book}</Link>
        </div>
      )}
    </div>
  )
}
