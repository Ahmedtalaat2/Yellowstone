'use client'
import { usePathname } from 'next/navigation'

/** The address the visitor sees. Cached Arabic pages are built under /ar internally, so drop that prefix. */
export function usePublicPath() {
  const p = usePathname() || '/'
  if (p === '/ar') return '/'
  return p.startsWith('/ar/') ? p.slice(3) : p
}
