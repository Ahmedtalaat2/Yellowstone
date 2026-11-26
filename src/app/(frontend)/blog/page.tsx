import type { Metadata } from 'next'
import Link from 'next/link'
import { getPayloadClient } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { PostCard } from '@/components/site/PostCard'
import { postCategories } from '@/collections/Posts'

export const metadata: Metadata = {
  title: 'المدونة: أخبار وأدلة سوق العقارات في دبي',
  description: 'آخر أخبار سوق العقارات في الإمارات، أدلة المناطق، ونصائح الشراء والاستثمار من فريق يلوستون.',
  alternates: { canonical: '/blog' },
}
export const revalidate = 60

export default async function Blog({ searchParams }: { searchParams: Promise<{ cat?: string; page?: string }> }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const page = Math.max(1, Number(sp.page) || 1)
  const res = await payload.find({ collection: 'posts', overrideAccess: false, where: sp.cat ? { category: { equals: sp.cat } } : undefined, sort: '-publishedAt', limit: 12, page, depth: 1, locale: 'ar' })
  return (
    <Shell>
      <div className="page-head"><div className="container"><div className="kicker" style={{ color: 'var(--gold)' }}>Insights & News</div><h1>المدونة</h1><p>أخبار السوق، أدلة المناطق، ونصائح الشراء والاستثمار.</p></div></div>
      <div className="container" style={{ padding: '40px 0 90px' }}>
        <div className="cats">
          <Link className={`chip${!sp.cat ? ' on' : ''}`} href="/blog">الكل</Link>
          {postCategories.map((c) => <Link key={c.value} className={`chip${sp.cat === c.value ? ' on' : ''}`} href={`/blog?cat=${c.value}`}>{c.label.ar}</Link>)}
        </div>
        {res.docs.length ? <div className="posts">{res.docs.map((p) => <PostCard key={p.id} post={p} />)}</div> : <div className="empty">لا توجد مقالات في هذا القسم بعد.</div>}
        {res.totalPages > 1 && (
          <nav className="pager">{Array.from({ length: res.totalPages }, (_, i) => i + 1).map((n) => <Link key={n} className={n === page ? 'on' : ''} href={`/blog?${new URLSearchParams({ ...(sp.cat ? { cat: sp.cat } : {}), page: String(n) })}`}>{n}</Link>)}</nav>
        )}
      </div>
    </Shell>
  )
}
