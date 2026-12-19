'use client'
import React from 'react'
import { usePathname } from 'next/navigation'
import { useT } from './useT'

/** «العملاء»: one section, three pages (المسجلين / الليدز / الاستشارات). Shown on top of each of the three lists. */
export function ClientsTabs() {
  const path = usePathname() || ''
  const { T } = useT()
  const tabs: [string, string][] = [['/admin/collections/members', 'المسجلين'], ['/admin/collections/leads', 'الليدز'], ['/admin/collections/consultations', 'الاستشارات']]
  return (
    <nav className="ys-ctabs" aria-label={T('العملاء')}>
      <h1>{T('العملاء')}</h1>
      <div>
        {tabs.map(([href, label]) => (
          <a key={href} href={href} className={path.startsWith(href) ? 'on' : ''} aria-current={path.startsWith(href) ? 'page' : undefined}>{T(label)}</a>
        ))}
      </div>
    </nav>
  )
}
