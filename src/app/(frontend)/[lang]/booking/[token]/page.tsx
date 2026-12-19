import type { Metadata } from 'next'
import { Shell } from '@/components/site/Shell'
import { ManageBooking } from '@/components/platform/ManageBooking'
import { asLang } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'

type LP = Promise<{ lang: string; token: string }>

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  return { title: tp2(lang).book.yourBooking, robots: { index: false, follow: false }, referrer: 'no-referrer' }
}

export default async function BookingPage({ params }: { params: LP }) {
  const { lang: l, token } = await params
  const lang = asLang(l)
  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><h1>{tp2(lang).book.yourBooking}</h1></div></div>
      <div className="container bk-page"><ManageBooking token={token} /></div>
    </Shell>
  )
}
