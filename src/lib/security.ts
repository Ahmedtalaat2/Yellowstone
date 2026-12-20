import type { PayloadRequest } from 'payload'

/** JSON for <script type="application/ld+json">: "<" can't close the tag early. */
export const safeJson = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')

/** Only real web links (no javascript: or data: links). */
export const safeUrl = (v?: string | null) => (v && /^https:\/\/[^\s"'<>]+$/i.test(v.trim()) ? v.trim() : null)
export const validUrl = (v: unknown) => (!v || safeUrl(String(v)) ? true : 'لازم يبدأ بـ https:// / Must start with https://')

/** Tracking ids are short codes only, so nothing else can be slipped into the page's scripts. */
export const safeGaId = (v?: string | null) => (v && /^G-[A-Z0-9]{4,20}$/i.test(v.trim()) ? v.trim() : null)
export const safePixelId = (v?: string | null) => (v && /^\d{5,20}$/.test(v.trim()) ? v.trim() : null)

/**
 * Visitor's IP, for the per-IP limits. A visitor can send their own X-Forwarded-For, so its first
 * entry can be made up; the last one is added by our own proxy (Coolify) and can be trusted.
 * Behind Cloudflare set CLIENT_IP_HEADER=cf-connecting-ip (only safe once the server accepts
 * web traffic from Cloudflare alone).
 */
export const clientIp = (req: Pick<PayloadRequest, 'headers'>) => {
  const h = (process.env.CLIENT_IP_HEADER || '').trim().toLowerCase()
  const own = h ? (req.headers.get(h) || '').trim() : ''
  if (own) return own
  const chain = (req.headers.get('x-forwarded-for') || '').split(',').map((x) => x.trim()).filter(Boolean)
  return chain[chain.length - 1] || req.headers.get('x-real-ip') || 'unknown'
}

const hits = new Map<string, number[]>()
/** Simple per-IP limit: at most `max` calls per `windowMs` for each `bucket`. */
export function allow(bucket: string, ip: string, max: number, windowMs: number) {
  const now = Date.now()
  const key = `${bucket}:${ip}`
  const list = (hits.get(key) || []).filter((t) => now - t < windowMs)
  if (list.length >= max) { hits.set(key, list); return false }
  list.push(now)
  hits.set(key, list)
  if (hits.size > 20000) for (const [k, v] of hits) if (!v.some((t) => now - t < 3600000)) hits.delete(k)
  return true
}
export const tooMany = () => Response.json({ message: 'Too many requests' }, { status: 429, headers: { 'Retry-After': '60' } })
