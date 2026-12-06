import type { PayloadRequest } from 'payload'

/** JSON for <script type="application/ld+json">: "<" can't close the tag early. */
export const safeJson = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c')

/** Only real web links (no javascript: or data: links). */
export const safeUrl = (v?: string | null) => (v && /^https:\/\/[^\s"'<>]+$/i.test(v.trim()) ? v.trim() : null)
export const validUrl = (v: unknown) => (!v || safeUrl(String(v)) ? true : 'لازم يبدأ بـ https:// / Must start with https://')

/** Tracking ids are short codes only, so nothing else can be slipped into the page's scripts. */
export const safeGaId = (v?: string | null) => (v && /^G-[A-Z0-9]{4,20}$/i.test(v.trim()) ? v.trim() : null)
export const safePixelId = (v?: string | null) => (v && /^\d{5,20}$/.test(v.trim()) ? v.trim() : null)

/** Visitor's IP as seen by the proxy in front of the app. */
export const clientIp = (req: Pick<PayloadRequest, 'headers'>) =>
  (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'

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
