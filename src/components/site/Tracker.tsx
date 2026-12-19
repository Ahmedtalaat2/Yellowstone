'use client'
import { useEffect } from 'react'
import { usePublicPath } from './usePublicPath'

/** Counts a page view in our own database (no cookies, no personal data). */
export function Tracker({ lang }: { lang: string }) {
  const path = usePublicPath()
  useEffect(() => {
    if (!path) return
    let visitor = ''
    try {
      visitor = localStorage.getItem('ys-vid') || ''
      if (!visitor) { visitor = Math.random().toString(36).slice(2) + Date.now().toString(36); localStorage.setItem('ys-vid', visitor) }
    } catch {}
    const qs = new URLSearchParams(window.location.search)
    const body = JSON.stringify({ path, lang, visitor, ref: document.referrer, utm: qs.get('utm_source') || '' })
    // time the page is visible: sent when the visitor leaves or hides it (counts toward their interests)
    let viewId = 0
    let visibleSince = document.visibilityState === 'visible' ? Date.now() : 0
    let total = 0
    const send = () => {
      if (visibleSince) { total += Date.now() - visibleSince; visibleSince = 0 }
      if (!viewId || total < 3000) return
      const b = JSON.stringify({ id: viewId, visitor, seconds: Math.round(total / 1000) })
      try { navigator.sendBeacon?.('/api/page-views/dwell', b) } catch {}
    }
    const onVis = () => { if (document.visibilityState === 'hidden') send(); else visibleSince = Date.now() }
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('pagehide', send)
    fetch('/api/page-views/track', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { viewId = Number(d?.id) || 0 })
      .catch(() => {})
    return () => { send(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', send) }
  }, [path, lang])
  return null
}
