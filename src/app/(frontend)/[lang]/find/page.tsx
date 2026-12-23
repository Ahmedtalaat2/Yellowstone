import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { PropertyCard } from '@/components/site/PropertyCard'
import { LeadForm } from '@/components/site/LeadForm'
import { PropertyPicker } from '@/components/platform/PropertyPicker'
import { asLang, lp } from '@/lib/i18n'
import { formatPrice } from '@/lib/fmt'
import { boardRows, loadStats } from '@/lib/market'
import { needLabel, pickerFlow, pickerSegments } from '@/lib/picker'
import type { Property } from '@/payload-types'

// reads the visitor's answers from the address on each visit
export const dynamic = 'force-dynamic'
type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>
type Svc = { kind: string; name?: string; minutes?: number | null }
type AreaDoc = { id: number; name?: string; slug?: string; services?: Svc[] | null }
type Any = Record<string, any>

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const title = lang === 'en' ? 'Help me choose a property' : 'ساعدني أختار عقار'
  return { title, alternates: { canonical: lp(lang, '/find'), languages: { ar: '/find', en: '/en/find' } } }
}

const NEAR = 15 // minutes by car that still count as "close"

export default async function FindPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const ar = lang !== 'en'
  const sp = await searchParams
  const [s, areas] = await Promise.all([
    getSettings(lang),
    cachedFind({ collection: 'areas', limit: 300, depth: 0, locale: lang, sort: 'name' }),
  ])
  const areaDocs = (areas.docs as never as AreaDoc[]).filter((a) => a.name)
  const areaOpts = areaDocs.map((a) => ({ v: String(a.id), l: a.name as string }))

  const seg = pickerSegments(lang).find((x) => x.v === sp.s)
  const flow = seg ? pickerFlow(seg.v, lang, areaOpts) : []
  const done = !!seg && flow.every((st) => sp[st.key])
  const init: Record<string, string> = {}
  if (done) for (const k of ['s', ...flow.map((f) => f.key)]) init[k] = sp[k] as string

  // ---------- what the client told us ----------
  const g = seg?.v || ''
  const [min, max] = (sp.b || '').split('-').map((v) => (v ? Number(v) : undefined))
  const beds = sp.r != null ? Number(sp.r) : undefined
  const want = (sp.n && sp.n !== 'none' ? sp.n.split(',') : []).filter(Boolean)
  const areaId = sp.a && sp.a !== 'any' ? Number(sp.a) : undefined
  const isRent = g === 'tenant'
  const forYield = g === 'income' || (g === 'golden' && sp.t === 'rent')

  let rows: { p: Property; why: string[]; score: number }[] = []
  let bestAreas: { a: AreaDoc; why: string[] }[] = []
  let widened = false
  if (done) {
    // area yields from the official market figures (sale vs rent averages)
    let yields = new Map<number, number>()
    try { yields = new Map(boardRows(await loadStats(), 'sale').filter((r) => r.areaId && r.yieldPct).map((r) => [r.areaId as number, r.yieldPct as number])) } catch {}
    const near = (a: AreaDoc | undefined, k: string) => (a?.services || []).filter((x) => x.kind === k && (x.minutes == null || x.minutes <= NEAR)).sort((x, y) => (x.minutes ?? 99) - (y.minutes ?? 99))[0]
    const svcWhy = (a: AreaDoc | undefined) => want.map((k) => { const n = near(a, k); return n ? `${needLabel(k, lang)}${n.minutes ? ` ${n.minutes} ${ar ? 'د' : 'min'}` : ''}` : '' }).filter(Boolean)

    // best areas for this client: services they asked for + yield for investors
    bestAreas = areaDocs
      .map((a) => {
        const why = svcWhy(a)
        const y = yields.get(a.id)
        if (forYield && y) why.unshift(`${ar ? 'عائد' : 'Yield'} ${y}%`)
        return { a, why, sc: why.length * 2 + (forYield && y ? y : 0) }
      })
      .filter((x) => x.sc > 0)
      .sort((x, y) => y.sc - x.sc)
      .slice(0, 3)
      .map(({ a, why }) => ({ a, why }))

    const base: Where[] = [{ availability: { equals: 'available' } }, { purpose: { equals: isRent ? 'rent' : 'sale' } }, { category: { not_equals: 'commercial' } }]
    if (sp.c === 'ready' || (g === 'golden' && sp.c === 'ready')) base.push({ completion: { equals: 'ready' } })
    if (sp.c === 'offplan' || g === 'growth') base.push({ completion: { equals: 'offplan' } })
    if (sp.t === 'villa') base.push({ type: { in: ['villa', 'townhouse'] } })
    if (sp.t === 'apartment') base.push({ type: { in: ['apartment', 'studio', 'penthouse'] } })
    if (sp.f === 'yes') base.push({ furnished: { equals: true } })
    if (g === 'golden') base.push({ price: { greater_than_equal: 2000000 } })
    const price = (stretch: number): Where[] => [
      ...(min ? [{ price: { greater_than_equal: Math.round(min * (2 - stretch)) } }] : []),
      ...(max ? [{ price: { less_than_equal: Math.round(max * stretch) } }] : []),
    ]
    const find = (w: Where[]) => cachedFind({ collection: 'properties', overrideAccess: false, limit: 120, depth: 2, locale: lang, sort: 'price', where: { and: w } })
    let docs = (await find([...base, ...price(1), ...(areaId ? [{ area: { equals: areaId } }] : [])])).docs as Property[]
    if (!docs.length) { docs = (await find([...base, ...price(1.1)])).docs as Property[]; widened = docs.length > 0 }

    rows = docs.map((p) => {
      const a = (typeof p.area === 'object' ? p.area : areaDocs.find((x) => x.id === p.area)) as AreaDoc | undefined
      const proj = (typeof p.project === 'object' ? p.project : null) as Any | null
      const why: string[] = []
      let score = 0
      if (areaId && a?.id === areaId) score += 4
      if (beds != null && p.bedrooms != null) {
        const ok = g === 'family' ? p.bedrooms >= beds : p.bedrooms === beds || (beds === 3 && p.bedrooms >= 3)
        if (ok) { score += 3; why.push(p.bedrooms === 0 ? (ar ? 'استوديو' : 'Studio') : ar ? `${p.bedrooms} غرف` : `${p.bedrooms} beds`) }
        else score -= Math.min(3, Math.abs(p.bedrooms - beds))
      }
      const sv = svcWhy(a)
      score += sv.length * 2
      why.push(...sv)
      const y = a ? yields.get(a.id) : undefined
      if (forYield && y) { score += y; why.push(`${ar ? 'عائد المنطقة' : 'Area yield'} ${y}%`) }
      const plan = (proj?.paymentPlan || []) as { percent?: number; label?: string }[]
      if ((g === 'growth' || sp.c === 'offplan') && plan.length) { score += 2; why.push(`${ar ? 'خطة دفع' : 'Plan'} ${plan.map((m) => `${m.percent}%`).join('/')}`) }
      if (g === 'growth' && sp.h && sp.h !== 'any' && proj?.handover) {
        const yr = Number(String(proj.handover).match(/20\d\d/)?.[0] || 0)
        const lim = new Date().getFullYear() + Number(sp.h)
        if (yr && yr <= lim) { score += 2; why.push(`${ar ? 'تسليم' : 'Handover'} ${proj.handover}`) } else score -= 1
      }
      if (g === 'golden' && (p.price || 0) >= 2000000) why.unshift(ar ? 'مؤهلة للإقامة الذهبية' : 'Golden Visa eligible')
      if (g === 'first' && p.completion === 'ready') why.push(ar ? 'جاهزة' : 'Ready')
      if (isRent && p.cheques) why.push(ar ? `${p.cheques} شيكات` : `${p.cheques} cheques`)
      return { p, why: why.slice(0, 4), score }
    })
    rows.sort((x, y) => y.score - x.score || (x.p.price || 0) - (y.p.price || 0))
    rows = rows.slice(0, 9)
  }

  // the client's need in one sentence
  const summary: string[] = []
  if (done && seg) {
    summary.push(seg.l)
    const fo = (k: string) => flow.find((f) => f.key === k)?.opts.find((o) => o.v === sp[k])?.l
    for (const k of ['r', 't', 'b', 'c', 'h', 'f']) { const v = fo(k); if (v) summary.push(v) }
    if (want.length) summary.push(`${ar ? 'قريب من' : 'near'} ${want.map((k) => needLabel(k, lang)).join(ar ? ' و' : ', ')}`)
    const an = areaOpts.find((x) => Number(x.v) === areaId)?.l
    if (an) summary.push(an)
  }

  return (
    <Shell lang={lang}>
      <div className="container find">
        <div className="find-head">
          <h1>{ar ? 'ساعدني أختار عقار' : 'Help me choose a property'}</h1>
          <p className="section-sub">{ar ? 'قولنا إنت مين وبتدوّر على إيه، ونرشّحلك الوحدات والمناطق اللي تناسبك فعلاً.' : 'Tell us who you are and what you need, and we will match the units and areas that truly fit.'}</p>
        </div>
        <PropertyPicker key={JSON.stringify(init)} areas={areaOpts} base={lp(lang, '/find')} lang={lang} init={init} />
        {done && (
          <section id="results" className="find-res">
            <div className="find-sum"><small>{ar ? 'فهمنا إنك' : 'We understood'}</small><p>{summary.map((x, i) => <span key={i}>{x}</span>)}</p></div>

            {bestAreas.length > 0 && !areaId && (
              <div className="find-areas">
                <h2 className="h2">{ar ? 'المناطق الأنسب ليك' : 'Areas that fit you best'}</h2>
                <div className="find-area-grid">
                  {bestAreas.map(({ a, why }) => (
                    <Link key={a.id} href={lp(lang, `/areas/${a.slug}`)} className="find-area">
                      <b>{a.name}</b>
                      <span>{why.slice(0, 4).map((w, i) => <em key={i}>{w}</em>)}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            <div className="section-head"><div>
              <h2 className="h2">{rows.length ? (ar ? `${rows.length} وحدات تناسبك` : `${rows.length} units that fit`) : (ar ? 'مفيش وحدات بالمواصفات دي دلوقتي' : 'No units match right now')}</h2>
              <p className="section-sub">{widened ? (ar ? 'مفيش وحدات مطابقة بالظبط، فدي أقرب اختيارات ليك.' : 'Nothing matched exactly, so these are the closest picks.') : rows.length ? (ar ? 'مرتبة من الأنسب ليك، وتحت كل وحدة سبب ترشيحها.' : 'Best fit first, with the reason under each unit.') : (ar ? 'جرّب ميزانية تانية، أو سيب رقمك ونبعتلك أول ما يظهر حاجة.' : 'Try another budget, or leave your number and we will tell you when one comes up.')}</p>
            </div>{rows.length > 0 && <Link className="more" href={lp(lang, `/properties${isRent ? '?purpose=rent' : ''}`)}>{ar ? 'كل الوحدات' : 'All units'}</Link>}</div>
            {rows.length > 0 && (
              <div className="grid">
                {rows.map(({ p, why }) => (
                  <div key={p.id} className="find-card">
                    <PropertyCard p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />
                    {why.length > 0 && <div className="find-why"><small>{ar ? 'ليه مناسبة ليك' : 'Why it fits'}</small>{why.map((w, i) => <span key={i}>✓ {w}</span>)}</div>}
                  </div>
                ))}
              </div>
            )}
            {g === 'golden' && rows.length > 0 && <p className="find-note">{ar ? `الإقامة الذهبية محتاجة إن قيمة العقار ${formatPrice(2000000, lang)} أو أكتر. مستشارنا يأكدلك الشروط قبل الشرا.` : `The Golden Visa needs property worth ${formatPrice(2000000, lang)} or more. An adviser will confirm the rules before you buy.`}</p>}
            <div className="find-lead">
              <div><b>{ar ? 'عايز ترشيحات أكتر؟' : 'Want more picks?'}</b><span>{ar ? 'اختياري: سيب اسمك ورقمك ومستشارنا يبعتلك الأنسب.' : 'Optional: leave your name and number and an adviser will send the best fits.'}</span></div>
              <LeadForm variant="recommendations" />
            </div>
          </section>
        )}
      </div>
    </Shell>
  )
}
