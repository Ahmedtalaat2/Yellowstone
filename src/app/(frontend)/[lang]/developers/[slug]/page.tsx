import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { getPayloadClient, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectCard } from '@/components/site/ProjectCard'
import { asLang, lp, t, type Lang } from '@/lib/i18n'

export const revalidate = 60
// pages are built on first visit, then cached (cleared when the admin saves)
export function generateStaticParams() { return [] }
type Params = Promise<{ slug: string; lang: string }>

async function get(slug: string, lang: Lang) {
  const payload = await getPayloadClient()
  return (await payload.find({ collection: 'developers', where: { slug: { equals: decodeURIComponent(slug) } }, limit: 1, depth: 1, locale: lang })).docs[0]
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const x = t(lang).devs
  const d = await get(slug, lang)
  if (!d) return {}
  return { title: d.seo?.metaTitle || x.of(d.name), description: d.seo?.metaDescription || x.pageDesc(d.name), alternates: { canonical: lp(lang, `/developers/${d.slug}`) } }
}

export default async function DevPage({ params }: { params: Params }) {
  const { slug, lang: l } = await params
  const lang = asLang(l)
  const x = t(lang).devs
  const d = await get(slug, lang)
  if (!d) notFound()
  const s = await getSettings(lang)
  const payload = await getPayloadClient()
  const projects = await payload.find({ collection: 'projects', overrideAccess: false, where: { developer: { equals: d.id } }, limit: 50, depth: 1, locale: lang })
  return (
    <Shell lang={lang}>
      <div className="page-title"><div className="container"><div className="crumbs" style={{ paddingTop: 0, marginBottom: 10 }}><Link href={lp(lang, '/developers')}>{t(lang).nav.developers}</Link> › {d.name}</div><h1>{x.of(d.name)}</h1><p>{t(lang).areas.count(projects.totalDocs)}</p></div></div>
      <div className="container" style={{ padding: '40px 0 90px' }}>
        {d.description && <div className="prose" style={{ maxWidth: 820, marginBottom: 40 }}><RichText data={d.description} /></div>}
        {projects.docs.length ? <div className="grid">{projects.docs.map((p) => <ProjectCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div> : <div className="empty"><b style={{ display: 'block', color: 'var(--ink)', fontSize: 18, marginBottom: 8 }}>{t(lang).areas.soon}</b>{t(lang).areas.soonSub}<div style={{ marginTop: 18 }}><a href={lp(lang, '/contact')} className="btn btn-dark">{t(lang).nav.contact}</a></div></div>}
      </div>
    </Shell>
  )
}
