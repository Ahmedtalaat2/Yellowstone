import type { MetadataRoute } from 'next'
import { getPayloadClient, noDbAtBuild } from '@/lib/payload'

export const revalidate = 3600

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://jisrix.com'
  // GitHub build has no database: start with the fixed pages; the full list replaces it within the hour.
  if (noDbAtBuild) return [site, `${site}/en`].map((url) => ({ url }))
  const payload = await getPayloadClient()
  const [projects, posts, areas, devs, props] = await Promise.all(
    (['projects', 'posts', 'areas', 'developers', 'properties'] as const).map((c) => payload.find({ collection: c, overrideAccess: false, limit: 5000, depth: 0, select: { slug: true, updatedAt: true } })),
  )
  const map = (base: string, docs: { slug?: string | null; updatedAt: string }[], priority: number) =>
    docs.map((d) => ({ url: `${site}/${base}/${encodeURI(d.slug || '')}`, lastModified: d.updatedAt, priority }))
  const ar = [
    { url: site, priority: 1, changeFrequency: 'daily' },
    { url: `${site}/projects`, priority: 0.9, changeFrequency: 'daily' },
    { url: `${site}/properties`, priority: 0.9, changeFrequency: 'daily' },
    { url: `${site}/blog`, priority: 0.8, changeFrequency: 'daily' },
    { url: `${site}/areas`, priority: 0.7 },
    { url: `${site}/developers`, priority: 0.7 },
    { url: `${site}/valuation`, priority: 0.7 },
    { url: `${site}/market`, priority: 0.7, changeFrequency: 'weekly' },
    { url: `${site}/map`, priority: 0.6 },
    { url: `${site}/find`, priority: 0.6 },
    { url: `${site}/book`, priority: 0.6 },
    { url: `${site}/about`, priority: 0.5 },
    { url: `${site}/contact`, priority: 0.5 },
    ...map('projects', projects.docs, 0.9),
    ...map('properties', props.docs, 0.8),
    ...map('blog', posts.docs, 0.7),
    ...map('areas', areas.docs, 0.7),
    ...map('developers', devs.docs, 0.6),
  ] as MetadataRoute.Sitemap
  const en = ar.map((e) => ({ ...e, url: e.url === site ? `${site}/en` : e.url.replace(site, `${site}/en`), priority: (e.priority ?? 0.5) * 0.9 }))
  return [...ar, ...en]
}
