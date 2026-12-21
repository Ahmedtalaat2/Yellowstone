import { NextResponse, type NextRequest } from 'next/server'

const MEMBER_COOKIE = 'jx-member'
const refPath = (ref: string | null) => { try { return ref ? new URL(ref).pathname : '' } catch { return '' } }

/**
 * Arabic is served at the root (/projects), English under /en (/en/projects).
 * Internally every page lives under app/(frontend)/[lang], so root paths are rewritten to /ar.
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  // The admin knows only staff accounts. A client signed in on the site (jx-member cookie) never reaches it:
  // the cookie is dropped on admin pages and on the API calls those pages make, so both sign-ins live side by side.
  if (pathname === '/admin' || pathname.startsWith('/admin/') || pathname.startsWith('/api/')) {
    const fromAdmin = !pathname.startsWith('/api/') || /^\/admin(\/|$)/.test(refPath(req.headers.get('referer')))
    const cookie = req.headers.get('cookie') || ''
    if (!fromAdmin || !cookie.includes(`${MEMBER_COOKIE}=`)) return NextResponse.next()
    const headers = new Headers(req.headers)
    headers.set('cookie', cookie.split(/;\s*/).filter((c) => !c.startsWith(`${MEMBER_COOKIE}=`)).join('; '))
    return NextResponse.next({ request: { headers } })
  }
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const headers = new Headers(req.headers); headers.set('x-lang', 'en')
    return NextResponse.next({ request: { headers } })
  }
  if (pathname === '/ar' || pathname.startsWith('/ar/')) {
    // our own rewrite below (some servers run the proxy again on it): let it through
    if (req.headers.get('x-lang') === 'ar') return NextResponse.next()
    const url = req.nextUrl.clone(); url.pathname = pathname.slice(3) || '/'
    return NextResponse.redirect(url, 308)
  }
  const url = req.nextUrl.clone()
  url.pathname = `/ar${pathname === '/' ? '' : pathname}`
  url.search = search
  const headers = new Headers(req.headers); headers.set('x-lang', 'ar')
  return NextResponse.rewrite(url, { request: { headers } })
}

export const config = {
  matcher: ['/admin', '/admin/:path*', '/api/:path*', '/((?!api|admin|_next|media|favicon|robots.txt|sitemap.xml|.*\\.[a-zA-Z0-9]+$).*)'],
}
