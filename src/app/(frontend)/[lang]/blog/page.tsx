import { onlyTranslated } from '@/lib/payload'
import type { Metadata } from 'next'
import Link from 'next/link'
import { cachedFind } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { PostCard } from '@/components/site/PostCard'
import { postCategories } from '@/collections/Posts'
import { asLang, lp, t } from '@/lib/i18n'

// reads the visitor's filters/login on each visit (kept explicit so the GitHub build without a database marks it the same)
export const dynamic = 'force-dynamic'

type LP = Promise<{ lang: string }>


export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const b = t(lang).blog
  return { title: b.metaTitle, description: b.metaDesc, alternates: { canonical: lp(lang, '/blog'), languages: { ar: '/blog', en: '/en/blog' } } }
}
export const revalidate = 60

export default async function Blog({ searchParams, params }: { searchParams: Promise<{ cat?: string; page?: string }>; params: LP }) {
  const lang = asLang((await params).lang)
  const b = t(lang).blog
  const sp = await searchParams
  const page = Math.max(1, Number(sp.page) || 1)
  const res = await cachedFind({ collection: 'posts', overrideAccess: false, where: sp.cat ? { category: { equals: sp.cat } } : undefined, sort: '-publishedAt', limit: 12, page, depth: 1, locale: lang })
  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><h1>{b.title}</h1><p>{b.sub}</p></div></div>
      <div className="container" style={{ padding: '20px 0 90px' }}>
        <div className="cats">
          <Link className={`chip${!sp.cat ? ' on' : ''}`} href={lp(lang, '/blog')}>{b.all}</Link>
          {postCategories.map((c) => <Link key={c.value} className={`chip${sp.cat === c.value ? ' on' : ''}`} href={lp(lang, `/blog?cat=${c.value}`)}>{c.label[lang]}</Link>)}
        </div>
        {onlyTranslated(lang, res.docs).length ? <div className="posts">{onlyTranslated(lang, res.docs).map((p) => <PostCard key={p.id} post={p} lang={lang} />)}</div> : <div className="empty">{b.empty}</div>}
        {res.totalPages > 1 && (
          <nav className="pager">{Array.from({ length: res.totalPages }, (_, i) => i + 1).map((n) => <Link key={n} className={n === page ? 'on' : ''} href={lp(lang, `/blog?`) + `${new URLSearchParams({ ...(sp.cat ? { cat: sp.cat } : {}), page: String(n) })}`}>{n}</Link>)}</nav>
        )}
      </div>
    </Shell>
  )
}
