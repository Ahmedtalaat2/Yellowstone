import type { Metadata } from 'next'
import { Shell } from '@/components/site/Shell'
import { CompareTable } from '@/components/platform/CompareTable'
import { asLang, lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'

type LP = Promise<{ lang: string }>

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  return { title: tp2(lang).compare.title, robots: { index: false }, alternates: { canonical: lp(lang, '/compare'), languages: { ar: '/compare', en: '/en/compare' } } }
}

export default async function ComparePage({ params }: { params: LP }) {
  const lang = asLang((await params).lang)
  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><h1>{tp2(lang).compare.title}</h1></div></div>
      <div className="container" style={{ padding: '32px 0 90px' }}><CompareTable /></div>
    </Shell>
  )
}
