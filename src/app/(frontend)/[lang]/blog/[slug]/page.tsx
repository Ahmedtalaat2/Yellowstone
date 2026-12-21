import { safeJson } from '@/lib/security'
import { onlyTranslated } from '@/lib/payload'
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
import { asLang, lp, t, type Lang } from '@/lib/i18n'

export const revalidate = 60
// pages are built on first visit, then cached (cleared when the admin saves)
export function generateStaticParams() { return [] }
type Params = Promise<{ slug: string; lang: string }>

async function getPost(slug: string, lang: Lang) {
  const payload = await getPayloadClient()
  const r = await payload.find({ collection: 'posts', overrideAccess: false, where: { slug: { equals: decodeURIComponent(slug) } }, limit: 1, depth: 2, locale: lang })
  return r.docs[0]
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const p = await getPost(slug, lang)
  if (!p) return {}
  const title = p.seo?.metaTitle || p.title
  const description = p.seo?.metaDescription || p.excerpt || ''
  const img = mediaUrl(p.seo?.ogImage || p.cover, 'hero')
  return { title, description, alternates: { canonical: lp(lang, `/blog/${p.slug}`), languages: { ar: `/blog/${p.slug}`, en: `/en/blog/${p.slug}` } }, openGraph: { type: 'article', title, description, images: img ? [img] : [], publishedTime: p.publishedAt || undefined } }
}

export default async function PostPage({ params }: { params: Params }) {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const b = t(lang).blog
  const L = (x: string) => lp(lang, x)
  const post = await getPost(slug, lang)
  if (!post) notFound()
  const s = await getSettings(lang)
  const payload = await getPayloadClient()
  const more = await payload.find({ collection: 'posts', overrideAccess: false, where: { id: { not_equals: post.id } }, limit: 4, sort: '-publishedAt', depth: 1, locale: lang })
  const related = (post.relatedProjects ?? []).filter((x) => typeof x === 'object')
  const cover = mediaUrl(post.cover, 'hero')
  const author = typeof post.author === 'object' ? post.author : null
  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'BlogPosting', headline: post.title, description: post.excerpt, image: cover ? [cover] : undefined,
    datePublished: post.publishedAt, dateModified: post.updatedAt, author: { '@type': 'Organization', name: 'Jisrix Real Estate' }, inLanguage: lang,
  }
  return (
    <Shell lang={lang}>
      <div className="container">
        <div className="crumbs"><Link href={L('/')}>{t(lang).nav.home}</Link> › <Link href={L('/blog')}>{b.title}</Link> › {categoryLabel(post.category, lang)}</div>
        <article className="article">
          <Link href={L(`/blog?cat=${post.category}`)} className="tag gold">{categoryLabel(post.category, lang)}</Link>
          <h1 style={{ marginTop: 16 }}>{post.title}</h1>
          <div className="meta">{post.publishedAt && <span>{dateAr(post.publishedAt, lang)}</span>}<span>{author?.name || b.team}</span></div>
          {cover && <div className="article-cover"><img src={cover} alt={post.title} /></div>}
          <div className="prose">{post.content ? <RichText data={post.content} /> : <p>{post.excerpt}</p>}</div>
          {related.length > 0 && (
            <div style={{ marginTop: 50 }}><h2 className="h2" style={{ fontSize: 26, marginBottom: 18 }}>{b.related}</h2>
              <div className="grid">{related.map((p) => typeof p === 'object' && <ProjectCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div></div>
          )}
          <div className="lead-box" style={{ marginTop: 50, gridTemplateColumns: '1fr' }}>
            <div className="l"><h2 className="h2" style={{ fontSize: 26, marginBottom: 8 }}>{b.need}</h2><p className="muted" style={{ marginBottom: 18 }}>{b.needSub}</p><LeadForm variant="recommendations" /></div>
          </div>
        </article>
        {onlyTranslated(lang, more.docs).length > 0 && (
          <section style={{ paddingBottom: 80 }}><div className="section-head"><div><h2 className="h2">{b.more}</h2><p className="section-sub">{lang === 'en' ? 'More reads you may find useful.' : 'مقالات تانية ممكن تفيدك.'}</p></div><Link href={`${lang === 'en' ? '/en' : ''}/blog`} className="more">{lang === 'en' ? 'All articles' : 'جميع المقالات'}</Link></div><div className="posts">{onlyTranslated(lang, more.docs).slice(0, 3).map((p) => <PostCard key={p.id} post={p} lang={lang} />)}</div></section>
        )}
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(jsonLd) }} />
    </Shell>
  )
}
