import type { Metadata } from 'next'
import { Shell } from '@/components/site/Shell'
import { AccountView } from '@/components/platform/AccountView'
import { asLang } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'

// reads the visitor's filters/login on each visit (kept explicit so the GitHub build without a database marks it the same)
export const dynamic = 'force-dynamic'

type LP = Promise<{ lang: string }>
type SP = Promise<Record<string, string | undefined>>

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  return { title: tp2(lang).acct.account, robots: { index: false } }
}

export default async function AccountPage({ params, searchParams }: { params: LP; searchParams: SP }) {
  const lang = asLang((await params).lang)
  const sp = await searchParams
  return (
    <Shell lang={lang}>
      <div className="container" style={{ padding: '40px 0 90px', maxWidth: 1000 }}><AccountView unsubscribed={sp.unsubscribed === '1'} /></div>
    </Shell>
  )
}
