'use client'
import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@payloadcms/ui'
import { isAdmin } from '../../access'
import { useT } from './useT'

function Item({ id, href, label, active }: { id: string; href: string; label: string; active: boolean }) {
  return (
    <Link id={id} href={href} className={`nav__link ys-nav-home${active ? ' is-active' : ''}`} prefetch={false}>
      {active && <div className="nav__link-indicator" />}
      <span className="nav__link-label">{label}</span>
    </Link>
  )
}

/** Extra links at the top of the sidebar: home + analytics (manager only). */
export function NavHome() {
  const path = usePathname() || ''
  const { user } = useAuth()
  const { T } = useT()
  return (
    <>
      <Item id="nav-home" href="/admin" label={T('الرئيسية')} active={path === '/admin' || path === '/admin/'} />
      {isAdmin(user as any) && <Item id="nav-analytics" href="/admin/analytics" label={T('الإحصائيات والتقارير')} active={path.startsWith('/admin/analytics')} />}
    </>
  )
}
