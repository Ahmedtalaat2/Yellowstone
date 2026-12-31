import crypto from 'node:crypto'
import type { Payload } from 'payload'
import { siteUrl } from './notify'

/**
 * Sign in with Google or Apple for site members (buyers), next to the e-mail code.
 * The keys live in the admin (site settings → integrations, manager only); a button shows on the site
 * only when its keys are filled in. Both end in the same member account, found by e-mail.
 */
export type Provider = 'google' | 'apple'
type Keys = { googleClientId?: string | null; googleClientSecret?: string | null; appleClientId?: string | null; appleTeamId?: string | null; appleKeyId?: string | null; applePrivateKey?: string | null }

const secret = () => process.env.PAYLOAD_SECRET || 'dev-secret'
const b64 = (v: Buffer | string) => Buffer.from(v).toString('base64url')
const hmac = (s: string) => crypto.createHmac('sha256', secret()).update(s).digest('base64url')

export async function oauthKeys(payload: Payload): Promise<Keys> {
  const s = (await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true }).catch(() => ({}))) as Keys
  return s || {}
}
export const providersOn = (k: Keys) => ({
  google: Boolean(k.googleClientId && k.googleClientSecret),
  apple: Boolean(k.appleClientId && k.appleTeamId && k.appleKeyId && k.applePrivateKey),
})

export const callbackUrl = (p: Provider) => siteUrl(`/api/members/oauth/${p}`)

/** Only a path on our own site, never another site. */
export const safeBack = (v: unknown) => { const s = String(v || '/'); return /^\/(?!\/)[^\s\\]*$/.test(s) ? s.slice(0, 300) : '/' }

/* state cookie: provider, random value, where to go back, visitor id; signed so it cannot be changed */
export const STATE_COOKIE = 'jx-oauth'
export function makeState(p: Provider, back: string, vid: string) {
  const nonce = crypto.randomBytes(16).toString('base64url')
  const body = b64(JSON.stringify({ p, n: nonce, b: back, v: vid.replace(/[^a-z0-9]/gi, '').slice(0, 32), t: Date.now() }))
  return { nonce, cookie: `${body}.${hmac(body)}` }
}
export function readState(cookie?: string | null): { p: Provider; n: string; b: string; v: string; t: number } | null {
  if (!cookie) return null
  const [body, sig] = cookie.split('.')
  if (!body || !sig) return null
  const good = hmac(body)
  if (good.length !== sig.length || !crypto.timingSafeEqual(Buffer.from(good), Buffer.from(sig))) return null
  try {
    const s = JSON.parse(Buffer.from(body, 'base64url').toString())
    if (Date.now() - Number(s.t) > 15 * 60 * 1000) return null
    return s
  } catch { return null }
}
// SameSite=None: Apple sends the visitor back with a POST from its own site
export const stateCookie = (v: string) => `${STATE_COOKIE}=${encodeURIComponent(v)}; Path=/api/members/oauth; HttpOnly; Secure; SameSite=None; Max-Age=900`
export const clearState = () => `${STATE_COOKIE}=; Path=/api/members/oauth; HttpOnly; Secure; SameSite=None; Max-Age=0`

export function authUrl(p: Provider, k: Keys, state: string, lang: string) {
  if (p === 'google') {
    const q = new URLSearchParams({ client_id: String(k.googleClientId), redirect_uri: callbackUrl('google'), response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account', hl: lang })
    return `https://accounts.google.com/o/oauth2/v2/auth?${q}`
  }
  const q = new URLSearchParams({ client_id: String(k.appleClientId), redirect_uri: callbackUrl('apple'), response_type: 'code', scope: 'name email', response_mode: 'form_post', state })
  return `https://appleid.apple.com/auth/authorize?${q}`
}

/** Apple wants a short signed token as the "client secret" (ES256 with the .p8 key from Apple). */
function appleSecret(k: Keys) {
  const now = Math.floor(Date.now() / 1000)
  const head = b64(JSON.stringify({ alg: 'ES256', kid: k.appleKeyId }))
  const body = b64(JSON.stringify({ iss: k.appleTeamId, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: k.appleClientId }))
  const key = String(k.applePrivateKey).replace(/\\n/g, '\n').trim()
  const sig = crypto.sign('sha256', Buffer.from(`${head}.${body}`), { key, dsaEncoding: 'ieee-p1363' })
  return `${head}.${body}.${b64(sig)}`
}

const claims = (jwt: string) => { try { return JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()) as Record<string, unknown> } catch { return {} } }

/**
 * Trades the one-time code for the person's e-mail. The token comes straight from Google / Apple over
 * HTTPS in answer to our own secret, so its claims are read as given; audience, issuer, expiry and a
 * confirmed e-mail are still checked.
 */
export async function exchange(p: Provider, k: Keys, code: string): Promise<{ email: string; name: string } | null> {
  const isG = p === 'google'
  const r = await fetch(isG ? 'https://oauth2.googleapis.com/token' : 'https://appleid.apple.com/auth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code, grant_type: 'authorization_code', redirect_uri: callbackUrl(p), client_id: String(isG ? k.googleClientId : k.appleClientId), client_secret: isG ? String(k.googleClientSecret) : appleSecret(k) }),
    signal: AbortSignal.timeout(15000),
  })
  const j = (await r.json().catch(() => ({}))) as { id_token?: string }
  if (!r.ok || !j.id_token) return null
  const c = claims(j.id_token)
  const iss = String(c.iss || '')
  const okIss = isG ? iss === 'https://accounts.google.com' || iss === 'accounts.google.com' : iss === 'https://appleid.apple.com'
  const aud = Array.isArray(c.aud) ? c.aud.map(String) : [String(c.aud || '')]
  const verified = c.email_verified === true || c.email_verified === 'true'
  if (!okIss || !aud.includes(String(isG ? k.googleClientId : k.appleClientId)) || Number(c.exp || 0) < Date.now() / 1000 || !verified || !c.email) return null
  return { email: String(c.email).toLowerCase().trim(), name: String(c.name || '').slice(0, 80) }
}
