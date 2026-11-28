import Link from 'next/link'
import { headers } from 'next/headers'
import { Shell } from '@/components/site/Shell'
import { lp, t, type Lang } from '@/lib/i18n'

export default async function NotFound() {
  const h = await headers()
  const lang: Lang = (h.get('x-lang') === 'en' ? 'en' : 'ar')
  const n = t(lang).nf
  return (
    <Shell lang={lang}>
      <div className="container" style={{ padding: '120px 0', textAlign: 'center' }}>
        <div className="latin" style={{ fontSize: 90, color: 'var(--gold)', lineHeight: 1 }}>404</div>
        <h1 className="h2" style={{ margin: '12px 0' }}>{n.title}</h1>
        <p className="muted" style={{ marginBottom: 24 }}>{n.sub}</p>
        <Link href={lp(lang, '/projects')} className="btn btn-dark">{n.btn}</Link>
      </div>
    </Shell>
  )
}
