import Link from 'next/link'
import { Shell } from '@/components/site/Shell'
import { LangSwitch } from '@/components/site/LangSwitch'
import { lp, t, type Lang } from '@/lib/i18n'

// No headers() here: reading the request would make every page of the site uncached (slow).
function Page({ lang }: { lang: Lang }) {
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

export default function NotFound() {
  return <LangSwitch ar={<Page lang="ar" />} en={<Page lang="en" />} />
}
