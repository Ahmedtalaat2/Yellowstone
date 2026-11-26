import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getPayloadClient, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectCard } from '@/components/site/ProjectCard'

export const revalidate = 60
type Params = Promise<{ slug: string }>

async function get(slug: string) {
  const payload = await getPayloadClient()
  return (await payload.find({ collection: 'areas', where: { slug: { equals: decodeURIComponent(slug) } }, limit: 1, depth: 1, locale: 'ar' })).docs[0]
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const a = await get((await params).slug)
  if (!a) return {}
  return { title: a.seo?.metaTitle || `عقارات للبيع في ${a.name}`, description: a.seo?.metaDescription || `اكتشف المشاريع والعقارات المتاحة في ${a.name}: شقق وفلل على الخارطة وجاهزة، مع الأسعار وخطط السداد.`, alternates: { canonical: `/areas/${a.slug}` } }
}

export default async function AreaPage({ params }: { params: Params }) {
  const a = await get((await params).slug)
  if (!a) notFound()
  const s = await getSettings()
  const payload = await getPayloadClient()
  const projects = await payload.find({ collection: 'projects', overrideAccess: false, where: { area: { equals: a.id } }, limit: 50, depth: 1, locale: 'ar' })
  return (
    <Shell>
      <div className="page-head"><div className="container"><div className="crumbs" style={{ paddingTop: 0, marginBottom: 10 }}><Link href="/areas">المناطق</Link> › {a.name}</div><h1>عقارات في {a.name}</h1><p>{projects.totalDocs} مشروع متاح</p></div></div>
      <div className="container" style={{ padding: '40px 0 90px' }}>
        {projects.docs.length ? <div className="grid">{projects.docs.map((p) => <ProjectCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} />)}</div> : <div className="empty"><b style={{ display: 'block', color: 'var(--ink)', fontSize: 18, marginBottom: 8 }}>مشاريع جديدة قريباً</b>تواصل مع فريقنا لمعرفة الوحدات المتاحة حالياً، وسنرسل لك الخيارات المناسبة.<div style={{ marginTop: 18 }}><a href="/contact" className="btn btn-dark">تواصل معنا</a></div></div>}
        {a.description && <div className="prose" style={{ maxWidth: 820, marginTop: 50 }}><h2>دليل {a.name}</h2><RichText data={a.description} /></div>}
      </div>
    </Shell>
  )
}
