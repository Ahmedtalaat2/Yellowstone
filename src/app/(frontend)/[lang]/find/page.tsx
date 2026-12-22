import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'
import { cachedFind, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { PropertyCard } from '@/components/site/PropertyCard'
import { LeadForm } from '@/components/site/LeadForm'
import { PropertyPicker } from '@/components/platform/PropertyPicker'
import { asLang, lp } from '@/lib/i18n'

// reads the visitor's answers from the address on each visit
export const dynamic = 'force-dynamic'
type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const title = lang === 'en' ? 'Help me choose a property' : 'ساعدني أختار عقار'
  return { title, alternates: { canonical: lp(lang, '/find'), languages: { ar: '/find', en: '/en/find' } } }
}

export default async function FindPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const ar = lang !== 'en'
  const sp = await searchParams
  const g = ['live', 'invest', 'rent'].includes(sp.g || '') ? (sp.g as string) : ''
  const [min, max] = (sp.b || '').split('-').map((v) => (v ? Number(v) : undefined))
  const areaId = sp.a && sp.a !== 'any' ? Number(sp.a) : undefined
  const done = !!g && !!sp.b
  const [s, areas] = await Promise.all([
    getSettings(lang),
    cachedFind({ collection: 'areas', limit: 200, depth: 0, locale: lang, sort: 'name', select: { name: true } as never }),
  ])
  const areaOpts = (areas.docs as never as { id: number; name?: string }[]).filter((a) => a.name).map((a) => ({ v: String(a.id), l: a.name as string }))

  let docs: Awaited<ReturnType<typeof cachedFind<'properties'>>>['docs'] = []
  let widened = false
  if (done) {
    const base: Where[] = [{ availability: { equals: 'available' } }, { purpose: { equals: g === 'rent' ? 'rent' : 'sale' } }]
    if (g === 'live') base.push({ completion: { equals: 'ready' } })
    const price: Where[] = []
    if (min) price.push({ price: { greater_than_equal: min } })
    if (max) price.push({ price: { less_than_equal: max } })
    const find = (w: Where[]) => cachedFind({ collection: 'properties', overrideAccess: false, limit: 9, depth: 1, locale: lang, sort: 'price', where: { and: w } })
    docs = (await find([...base, ...price, ...(areaId ? [{ area: { equals: areaId } }] : [])])).docs
    // nothing in that area: show the same budget anywhere and say so
    if (!docs.length && areaId) { docs = (await find([...base, ...price])).docs; widened = docs.length > 0 }
  }
  const areaName = areaOpts.find((a) => Number(a.v) === areaId)?.l

  return (
    <Shell lang={lang}>
      <div className="container find">
        <div className="find-head">
          <h1>{ar ? 'ساعدني أختار عقار' : 'Help me choose a property'}</h1>
          <p className="section-sub">{ar ? '3 أسئلة سريعة، وبعدها تشوف الوحدات اللي تناسبك.' : 'Three quick questions, then the units that fit you.'}</p>
        </div>
        <PropertyPicker key={`${g}${sp.b}${sp.a}`} areas={areaOpts} base={lp(lang, '/find')} lang={lang} init={{ g, b: sp.b }} />
        {done && (
          <section id="results" className="find-res">
            <div className="section-head"><div>
              <h2 className="h2">{docs.length ? (ar ? `${docs.length} وحدات تناسبك` : `${docs.length} units that fit`) : (ar ? 'مفيش وحدات بالمواصفات دي دلوقتي' : 'No units match right now')}</h2>
              <p className="section-sub">{widened ? (ar ? `مفيش في ${areaName} بالميزانية دي، فدي وحدات في مناطق تانية.` : `None in ${areaName} for this budget, so here are other areas.`) : docs.length ? (ar ? 'مرتبة من الأرخص للأغلى.' : 'Cheapest first.') : (ar ? 'جرّب ميزانية تانية، أو سيب رقمك ونبعتلك أول ما يظهر حاجة.' : 'Try another budget, or leave your number and we will tell you when one comes up.')}</p>
            </div>{docs.length > 0 && <Link className="more" href={lp(lang, `/properties${g === 'rent' ? '?purpose=rent' : ''}`)}>{ar ? 'كل الوحدات' : 'All units'}</Link>}</div>
            {docs.length > 0 && <div className="grid">{docs.map((p) => <PropertyCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>}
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
