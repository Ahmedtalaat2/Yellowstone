import { NextResponse, type NextRequest } from 'next/server'

/**
 * Arabic is served at the root (/projects), English under /en (/en/projects).
 * Internally every page lives under app/(frontend)/[lang], so root paths are rewritten to /ar.
 */
export function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  if (pathname === '/en' || pathname.startsWith('/en/')) {
    const headers = new Headers(req.headers); headers.set('x-lang', 'en')
    return NextResponse.next({ request: { headers } })
  }
  if (pathname === '/ar' || pathname.startsWith('/ar/')) {
    const url = req.nextUrl.clone(); url.pathname = pathname.slice(3) || '/'
    return NextResponse.redirect(url, 308)
  }
  const url = req.nextUrl.clone()
  url.pathname = `/ar${pathname === '/' ? '' : pathname}`
  url.search = search
  return NextResponse.rewrite(url)
}

export const config = {
  matcher: ['/((?!api|admin|_next|media|favicon|robots.txt|sitemap.xml|.*\\.[a-zA-Z0-9]+$).*)'],
}
