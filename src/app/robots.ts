import type { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://jisrix.com'
  return { rules: [{ userAgent: '*', allow: ['/', '/api/media/'], disallow: ['/admin', '/api'] }], sitemap: `${site}/sitemap.xml` }
}
