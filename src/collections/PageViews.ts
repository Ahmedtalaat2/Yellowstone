import { allow, clientIp, tooMany } from '../lib/security'
import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'

/**
 * First-party page views (no cookies, no personal data): one row per page view.
 * `visitor` is a random id kept in the visitor's browser, so we can count unique visitors.
 */
const dubaiDay = (d = new Date()) => new Date(d.getTime() + 4 * 3600e3).toISOString().slice(0, 10)

const sourceOf = (ref: string, utm: string, host: string) => {
  const u = (utm || '').toLowerCase()
  if (u) {
    if (/insta|ig/.test(u)) return 'instagram'
    if (/face|fb|meta/.test(u)) return 'facebook'
    if (/google|gads|adwords/.test(u)) return 'google'
    if (/whats|wa/.test(u)) return 'whatsapp'
    if (/tiktok/.test(u)) return 'tiktok'
    return 'campaign'
  }
  if (!ref) return 'direct'
  let h = ''
  try { h = new URL(ref).hostname.replace(/^www\./, '') } catch { return 'other' }
  if (!h || h === host) return 'internal'
  if (/google\./.test(h)) return 'google'
  if (/bing\.|yahoo\.|duckduckgo|yandex/.test(h)) return 'search'
  if (/instagram/.test(h)) return 'instagram'
  if (/facebook|fb\.|messenger/.test(h)) return 'facebook'
  if (/whatsapp|wa\.me/.test(h)) return 'whatsapp'
  if (/tiktok/.test(h)) return 'tiktok'
  if (/t\.co|twitter|x\.com|linkedin|youtube|snapchat/.test(h)) return 'social'
  return 'other'
}

export const PageViews: CollectionConfig = {
  slug: 'page-views',
  labels: { singular: { ar: 'زيارة', en: 'Page view' }, plural: { ar: 'الزيارات', en: 'Page views' } },
  admin: { hidden: true, useAsTitle: 'path' },
  access: { create: () => false, read: ({ req }) => isAdmin(req.user as never), update: () => false, delete: ({ req }) => isAdmin(req.user as never) },
  timestamps: true,
  endpoints: [
    {
      // POST /api/page-views/track  { path, ref, utm, visitor, lang }
      path: '/track',
      method: 'post',
      handler: async (req) => {
        if (!allow('track', clientIp(req), 60, 60 * 1000)) return tooMany()
        let b: Record<string, unknown> = {}
        try { b = (await req.json?.()) || {} } catch {}
        const path = String(b.path || '').slice(0, 300)
        if (!path.startsWith('/') || path.startsWith('/admin') || path.startsWith('/api')) return Response.json({ ok: false }, { status: 400 })
        const ua = req.headers.get('user-agent') || ''
        if (/bot|crawl|spider|preview|headless|lighthouse/i.test(ua)) return Response.json({ ok: true })
        const host = (req.headers.get('host') || '').replace(/^www\./, '').split(':')[0]
        const bare = path.replace(/^\/en(?=\/|$)/, '') || '/'
        const m = bare.match(/^\/(projects|properties|blog|areas|developers)\/([^/?#]+)/)
        const kinds: Record<string, 'project' | 'property' | 'post' | 'area' | 'developer'> = { projects: 'project', properties: 'property', blog: 'post', areas: 'area', developers: 'developer' }
        const kind: 'home' | 'page' | 'project' | 'property' | 'post' | 'area' | 'developer' = m ? kinds[m[1]] : bare === '/' ? 'home' : 'page'
        let refId: number | undefined
        if (m && (kind === 'project' || kind === 'property')) {
          const r = await req.payload.find({ collection: kind === 'project' ? 'projects' : 'properties', where: { slug: { equals: decodeURIComponent(m[2]) } }, limit: 1, depth: 0, select: { slug: true }, overrideAccess: true })
          refId = r.docs[0]?.id as number | undefined
        }
        await req.payload.create({
          collection: 'page-views',
          overrideAccess: true,
          data: {
            path: bare, kind, refId, lang: b.lang === 'en' ? 'en' : 'ar',
            source: sourceOf(String(b.ref || ''), String(b.utm || ''), host),
            visitor: String(b.visitor || '').replace(/[^a-z0-9]/gi, '').slice(0, 32) || 'anon',
            day: dubaiDay(),
            device: /mobi|android|iphone/i.test(ua) ? 'mobile' : 'desktop',
          },
        })
        return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
      },
    },
  ],
  fields: [
    { name: 'path', type: 'text', required: true, index: true },
    { name: 'kind', type: 'text', index: true },
    { name: 'refId', type: 'number', index: true },
    { name: 'lang', type: 'text' },
    { name: 'source', type: 'text', index: true },
    { name: 'visitor', type: 'text', index: true },
    { name: 'day', type: 'text', index: true },
    { name: 'device', type: 'text' },
  ],
}
