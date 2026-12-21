import type { Endpoint } from 'payload'
import { isAdmin } from '../access'
import { allow, clientIp } from '../lib/security'

/**
 * The "الربط" settings tab opens only after the signed-in manager types their password again.
 * POST /api/users/confirm-password { password } → { ok }
 */
export const confirmPassword: Endpoint = {
  path: '/confirm-password',
  method: 'post',
  handler: async (req) => {
    const u = req.user as { email?: string; username?: string; collection?: string } | null
    if (!u || u.collection !== 'users' || !isAdmin(u as never)) return Response.json({ ok: false }, { status: 403 })
    if (!allow('confirm-pw', `${clientIp(req)}:${u.email || u.username}`, 6, 15 * 60 * 1000)) return Response.json({ ok: false, many: true }, { status: 429 })
    let password = ''
    try { password = String(((await req.json?.()) as { password?: string })?.password || '') } catch {}
    if (!password) return Response.json({ ok: false }, { status: 400 })
    try {
      await req.payload.login({ collection: 'users', data: (u.email ? { email: String(u.email), password } : { username: String(u.username), password }) as never })
      return Response.json({ ok: true })
    } catch {
      return Response.json({ ok: false }, { status: 401 })
    }
  },
}
