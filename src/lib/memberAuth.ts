import crypto from 'node:crypto'
import type { AuthStrategy } from 'payload'

/**
 * Site members (buyers) sign in with a 6-digit code sent to their e-mail. No password.
 * Their session is a signed cookie `jx-member`, separate from the dashboard login,
 * so a member can never reach the dashboard and staff sessions are never touched.
 */
export const MEMBER_COOKIE = 'jx-member'
const DAYS = 30
const secret = () => process.env.PAYLOAD_SECRET || 'dev-secret'

const sign = (data: string) => crypto.createHmac('sha256', secret()).update(data).digest('base64url')

export function makeMemberToken(id: number | string) {
  const exp = Math.floor(Date.now() / 1000) + DAYS * 86400
  const body = `${id}.${exp}`
  return `${body}.${sign(body)}`
}

export function readMemberToken(token?: string | null): number | null {
  if (!token) return null
  const [id, exp, sig] = token.split('.')
  if (!id || !exp || !sig) return null
  const good = sign(`${id}.${exp}`)
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null
  if (Number(exp) < Date.now() / 1000) return null
  const n = Number(id)
  return Number.isInteger(n) && n > 0 ? n : null
}

const cookieFrom = (header: string | null, name: string) => {
  if (!header) return null
  for (const part of header.split(';')) {
    const [k, ...v] = part.trim().split('=')
    if (k === name) return decodeURIComponent(v.join('='))
  }
  return null
}

const secure = () => (process.env.NEXT_PUBLIC_SITE_URL || '').startsWith('https://')
export const memberCookie = (token: string) => `${MEMBER_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${DAYS * 86400}${secure() ? '; Secure' : ''}`
export const clearMemberCookie = () => `${MEMBER_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure() ? '; Secure' : ''}`

/** One-time codes are stored only as a hash. */
export const hashCode = (email: string, code: string) => crypto.createHmac('sha256', secret()).update(`${email.toLowerCase()}:${code}`).digest('hex')
export const newCode = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0')
export const newToken = () => crypto.randomBytes(18).toString('base64url')

export const memberStrategy: AuthStrategy = {
  name: 'member-cookie',
  authenticate: async ({ headers, payload }) => {
    const id = readMemberToken(cookieFrom(headers.get('cookie'), MEMBER_COOKIE))
    if (!id) return { user: null }
    const doc = await payload.findByID({ collection: 'members', id, depth: 0, overrideAccess: true, disableErrors: true })
    if (!doc || (doc as { blocked?: boolean }).blocked) return { user: null }
    return { user: { ...(doc as object), collection: 'members' } as never }
  },
}

/** Server components: who is the member on this request (or null). */
export function memberIdFromCookie(value?: string | null) {
  return readMemberToken(value)
}
