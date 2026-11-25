import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getPayloadClient, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectCard } from '@/components/site/ProjectCard'
import { PostCard } from '@/components/site/PostCard'
import { LeadForm } from '@/components/site/LeadForm'
import { categoryLabel, dateAr, mediaUrl } from '@/lib/format'

export const revalidate = 60
type Params = Promise<{ slug: string }>

async function getPost(slug: string) {
  const payload = await getPayloadClient()
  const r = await payload.find({ collection: 'posts', overrideAccess: false, where: { slug: { equals: decodeURIComponent(slug) } }, limit: 1, depth: 2, locale: 'ar' })
  return r.docs[0]
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const p = await getPost((await params).slug)
  if (!p) return {}
  const title = p.seo?.metaTitle || p.title
  const description = p.seo?.metaDescription || p.excerpt || ''
  const img = mediaUrl(p.seo?.ogImage || p.cover, 'hero')
  return { title, description, alternates: { canonical: `/blog/${p.slug}` }, openGraph: { type: 'article', title, description, images: img ? [img] : [], publishedTime: p.publishedAt || undefined } }
}

export default async function PostPage({ params }: { params: Params }) {
  const post = await getPost((await params).slug)
  if (!post) notFound()
  const s = await getSettings()
  const payload = await getPayloadClient()
  const more = await payload.find({ collection: 'posts', overrideAccess: false, where: { id: { not_equals: post.id } }, limit: 3, sort: '-publishedAt', depth: 1, locale: 'ar' })
  const related = (post.relatedProjects ?? []).filter((x) => typeof x === 'object')
  const cover = mediaUrl(post.cover, 'hero')
  const author = typeof post.author === 'object' ? post.author : null
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt, image: cover ? [cover] : undefined,
    datePublished: post.publishedAt, dateModified: post.updatedAt, author: { '@type': 'Organization', name: 'Yellowstone Real Estate' }, inLanguage: 'ar',
  }
  return (
    <Shell>
      <div className="container">
        <div className="crumbs"><Link href="/">الرئيسية</Link> › <Link href="/blog">المدونة</Link> › {categoryLabel(post.category)}</div>
        <article className="article">
          <Link href={`/blog?cat=${post.category}`} className="tag gold">{categoryLabel(post.category)}</Link>
          <h1 style={{ marginTop: 16 }}>{post.title}</h1>
          <div className="meta">{post.publishedAt && <span>{dateAr(post.publishedAt)}</span>}<span>{author?.name || 'فريق يلوستون'}</span></div>
          {cover && <div className="article-cover"><img src={cover} alt={post.title} /></div>}
          <div className="prose">{post.content ? <RichText data={post.content} /> : <p>{post.excerpt}</p>}</div>
          {related.length > 0 && (
            <div style={{ marginTop: 50 }}><h2 className="h2" style={{ fontSize: 26, marginBottom: 18 }}>مشاريع مرتبطة بالمقال</h2>
              <div className="grid">{related.map((p) => typeof p === 'object' && <ProjectCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} />)}</div></div>
          )}
          <div className="lead-box" style={{ marginTop: 50, gridTemplateColumns: '1fr' }}>
            <div className="l"><h2 className="h2" style={{ fontSize: 26, marginBottom: 8 }}>تحتاج استشارة مجانية؟</h2><p className="muted" style={{ marginBottom: 18 }}>اترك بياناتك وسيتواصل معك أحد مستشارينا.</p><LeadForm variant="recommendations" /></div>
          </div>
        </article>
        {more.docs.length > 0 && (
          <section style={{ paddingBottom: 80 }}><div className="section-head"><h2 className="h2">اقرأ أيضاً</h2></div><div className="posts">{more.docs.map((p) => <PostCard key={p.id} post={p} />)}</div></section>
        )}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </Shell>
  )
}
