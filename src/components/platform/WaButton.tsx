'use client'
import type { ReactNode } from 'react'

/**
 * WhatsApp click-to-chat with a ready message. Each tap is also saved as a lead
 * (source WhatsApp, with the unit / project), so the team sees it in «العملاء».
 */
export function WaButton({ href, kind, id, className, label, children }: { href: string; kind: 'property' | 'project' | 'developer' | 'area' | 'page'; id?: number | string; className?: string; label?: string; children: ReactNode }) {
  const log = () => {
    try {
      const body = JSON.stringify({ kind, id, page: location.pathname })
      if (!navigator.sendBeacon?.('/api/leads/wa', new Blob([body], { type: 'application/json' }))) {
        fetch('/api/leads/wa', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {})
      }
    } catch {}
  }
  return (
    <a href={href} target="_blank" rel="noopener" className={className} aria-label={label} onClick={log}>
      {children}
    </a>
  )
}
