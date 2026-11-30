import { JWTAuthentication, type AuthStrategy } from 'payload'

/**
 * While the site runs on plain http (the free sslip.io link), Chrome sends no Sec-Fetch-Site
 * header, and Payload then ignores the login cookie on page loads, so the admin keeps showing the
 * login page. When a request has neither Origin nor Sec-Fetch-Site, treat it as same-origin and run
 * Payload's normal cookie check. The cookie is SameSite=Lax, so other sites still can't use it, and
 * requests that do carry an Origin keep Payload's own allow-list check.
 */
export const plainHttpCookie: AuthStrategy = {
  name: 'plain-http-cookie',
  authenticate: async (args) => {
    const { headers } = args
    if (headers.get('Origin') || headers.get('Sec-Fetch-Site')) return { user: null }
    if (!(headers.get('cookie') || '').includes(`${args.payload.config.cookiePrefix}-token=`)) return { user: null }
    const h = new Headers(headers)
    h.set('Sec-Fetch-Site', 'same-origin')
    h.set('DisableAutologin', 'true')
    return JWTAuthentication({ ...args, headers: h, strategyName: 'local-jwt' })
  },
}
