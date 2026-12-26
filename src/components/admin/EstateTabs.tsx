'use client'
import React from 'react'
import { usePathname } from 'next/navigation'
import { useAuth, useEntityVisibility } from '@payloadcms/ui'
import { isDev } from '../../access'
import { useT } from './useT'

const SECTIONS: ['projects' | 'properties' | 'areas' | 'developers', string][] = [['projects', 'المشاريع'], ['properties', 'الوحدات'], ['areas', 'المناطق'], ['developers', 'المطوّرين']]

/** The four linked lists this person may open (a developer reaches their own company from its own link). */
export function useEstateSections() {
  const { user } = useAuth()
  const { isEntityVisible } = useEntityVisibility()
  const dev = isDev(user as any)
  return SECTIONS.filter(([slug]) => isEntityVisible({ collectionSlug: slug }) && !(dev && slug === 'developers'))
}

/** «العقارات»: one section, four linked lists. Shown on top of each of them. */
export function EstateTabs() {
  const path = usePathname() || ''
  const { T } = useT()
  const tabs = useEstateSections()
  return (
    <nav className="ys-ctabs ys-estate" aria-label={T('العقارات')}>
      <h1>{T('العقارات')}</h1>
      {tabs.length > 1 && (
        <div>
          {tabs.map(([slug, label]) => {
            const href = `/admin/collections/${slug}`
            const on = path.startsWith(href)
            return <a key={slug} href={href} className={on ? 'on' : ''} aria-current={on ? 'page' : undefined}>{T(label)}</a>
          })}
        </div>
      )}
    </nav>
  )
}
