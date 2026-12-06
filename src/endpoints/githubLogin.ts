import crypto from 'node:crypto'
import type { Endpoint } from 'payload'
import { allow, clientIp } from '../lib/security'
import { generatePayloadCookie } from 'payload/shared'

/**
 * "Forgot password": the manager proves who they are with a GitHub key (token) that can write to
 * the website's repository. Then the manager account gets a fresh password and is logged in.
 * POST /api/users/github-login  { token }
 */
const REPO = process.env.GITHUB_REPO || 'Ahmedtalaat2/Yellowstone'

export const githubLogin: Endpoint = {
  path: '/github-login',
  method: 'post',
  handler: async (req) => {
    const fail = (message: string, status = 400) => Response.json({ message }, { status })
    if (!allow('recover', clientIp(req), 5, 15 * 60 * 1000)) return fail('محاولات كتير. استنى ربع ساعة وجرّب تاني.', 429)
    let token = ''
    try {
      token = String(((await req.json?.()) as any)?.token || '').trim()
    } catch {}
    if (!token) return fail('اكتب مفتاح جيت هاب.')

    let gh: any = null
    try {
      const r = await fetch(`https://api.github.com/repos/${REPO}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'User-Agent': 'yellowstone-admin' },
        cache: 'no-store',
      })
      if (r.status === 401) return fail('المفتاح ده مش شغال أو انتهى.', 401)
      if (!r.ok) return fail('المفتاح ده مش مسموح له يوصل لريبو الموقع.', 403)
      gh = await r.json()
    } catch {
      return fail('مش قادر أوصل لجيت هاب دلوقتي، جرّب تاني.', 502)
    }
    if (!gh?.permissions?.push && !gh?.permissions?.admin) {
      return fail('المفتاح لازم يكون عليه Contents = Read and write على ريبو Yellowstone.', 403)
    }

    const { payload } = req
    const envEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase()
    let user: any = null
    if (envEmail) user = (await payload.find({ collection: 'users', where: { email: { equals: envEmail } }, limit: 1, overrideAccess: true })).docs[0]
    if (!user) user = (await payload.find({ collection: 'users', where: { role: { equals: 'admin' } }, sort: 'createdAt', limit: 1, overrideAccess: true })).docs[0]

    const password = crypto.randomBytes(24).toString('base64url')
    if (user) {
      await payload.update({ collection: 'users', id: user.id, data: { password, role: 'admin', loginAttempts: 0, lockUntil: null } as any, overrideAccess: true })
    } else {
      user = await payload.create({
        collection: 'users',
        data: { email: envEmail || 'manager@yellowstone.local', name: 'المدير', role: 'admin', password } as any,
        overrideAccess: true,
      })
    }

    const result = await payload.login({ collection: 'users', data: { email: user.email, password }, req })
    if (!result.token) return fail('حصلت مشكلة في الدخول، جرّب تاني.', 500)
    const usersCol = payload.collections.users.config
    const cookie = generatePayloadCookie({ collectionAuthConfig: usersCol.auth, cookiePrefix: payload.config.cookiePrefix, token: result.token })
    payload.logger.info(`Manager logged in with a GitHub key: ${user.email}`)
    return Response.json({ ok: true, email: user.email }, { headers: { 'Set-Cookie': cookie } })
  },
}
