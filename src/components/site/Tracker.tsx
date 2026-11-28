'use client'
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

/** Counts a page view in our own database (no cookies, no personal data). */
export function Tracker({ lang }: { lang: string }) {
  const path = usePathname()
  useEffect(() => {
    if (!path) return
    let visitor = ''
    try {
      visitor = localStorage.getItem('ys-vid') || ''
      if (!visitor) { visitor = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('ys-vid', visitor) }
    } catch {}
    const qs = new URLSearchParams(window.location.search)
    const body = JSON.stringify({ path, lang, visitor, ref: document.referrer, utm: qs.get('utm_source') || '' })
    fetch('/api/page-views/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
  }, [path, lang])
  return null
}
