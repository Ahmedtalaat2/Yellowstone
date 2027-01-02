import type { Metadata } from 'next'
import { Shell } from '@/components/site/Shell'
import { BookingForm } from '@/components/platform/BookingForm'
import { asLang, lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'

// reads the visitor's filters/login on each visit (kept explicit so the GitHub build without a database marks it the same)
export const dynamic = 'force-dynamic'

type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const x = tp2(lang).book
  return { title: x.title, description: x.sub, alternates: { canonical: lp(lang, '/book'), languages: { ar: '/book', en: '/en/book' } } }
}

const num = (v?: string) => (v && /^\d+$/.test(v) ? Number(v) : undefined)

export default async function BookPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const x = tp2(lang).book
  const sp = await searchParams
  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><h1>{x.title}</h1><p>{x.sub}</p></div></div>
      <div className="container bk-page"><BookingForm project={num(sp.project)} property={num(sp.property)} /></div>
    </Shell>
  )
}
