import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedFind } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ValuationForm } from '@/components/platform/ValuationForm'
import { asLang, lp, t } from '@/lib/i18n'

export const revalidate = 300
type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>
type Row = { key: string; nameAr?: string | null; nameEn?: string | null }

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const title = lang === 'en' ? 'What is my home worth?' : 'بيتك يسوى كام؟'
  const description = lang === 'en' ? 'A quick estimate of your Dubai home from official Dubai Land Department deals.' : 'تقدير سريع لسعر بيتك في دبي من صفقات دائرة الأراضي والأملاك الرسمية.'
  return { title, description, alternates: { canonical: lp(lang, '/valuation'), languages: { ar: '/valuation', en: '/en/valuation' } } }
}

/** «بيتك يسوى كام»: estimate from the deals uploaded in «أرقام السوق» (lib/dealHistory.ts). */
export default async function ValuationPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const sp = await searchParams
  const ar = lang !== 'en'
  const r = await cachedFind({ collection: 'deal-history' as never, where: { and: [{ scope: { equals: 'area' } }, { kind: { equals: 'sale' } }, { deals12: { greater_than: 0 } }] } as never, limit: 400, depth: 0, select: { key: true, nameAr: true, nameEn: true } as never })
  const areas = (r.docs as unknown as Row[])
    .map((d) => ({ v: d.key, l: (ar ? d.nameAr || d.nameEn : d.nameEn || d.nameAr) || d.key }))
    .sort((a, b) => a.l.localeCompare(b.l, lang))
  const area0 = areas.some((a) => a.v === sp.area) ? String(sp.area) : ''
  return (
    <Shell lang={lang}>
      <div className="container" style={{ padding: '28px 0 90px', maxWidth: 760 }}>
        <div className="crumbs"><Link href={lp(lang, '/')}>{t(lang).nav.home}</Link> › <Link href={lp(lang, '/market')}>{t(lang).nav.market}</Link> › {ar ? 'بيتك يسوى كام' : 'Home value'}</div>
        <h1 className="h2">{ar ? 'بيتك يسوى كام؟' : 'What is my home worth?'}</h1>
        <p className="section-sub" style={{ marginBottom: 20 }}>{ar ? 'اختار المنطقة ونوع الوحدة ومساحتها، ونحسبلك السعر من الصفقات الرسمية المسجلة.' : 'Pick the area, type and size: we work it out from official registered deals.'}</p>
        {areas.length ? <ValuationForm areas={areas} area0={area0} project0={area0 ? String(sp.project || '') : ''} /> : <div className="empty">{ar ? 'الأرقام هتظهر هنا قريب.' : 'Figures coming soon.'}</div>}
      </div>
    </Shell>
  )
}
