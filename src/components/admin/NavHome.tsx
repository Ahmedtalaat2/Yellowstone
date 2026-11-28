'use client'
import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@payloadcms/ui'
import { isAdmin } from '../../access'

function Item({ href, label, active }: { href: string; label: string; active: boolean }) {
  return (
    <Link href={href} className={`nav__link ys-nav-home${active ? ' is-active' : ''}`} prefetch={false}>
      {active && <div className="nav__link-indicator" />}
      <span className="nav__link-label">{label}</span>
    </Link>
  )
}

/** Extra links at the top of the sidebar: home + analytics (manager only). */
export function NavHome() {
  const path = usePathname() || ''
  const { user } = useAuth()
  return (
    <>
      <Item href="/admin" label="الرئيسية" active={path === '/admin' || path === '/admin/'} />
      {isAdmin(user as any) && <Item href="/admin/analytics" label="الإحصائيات والتقارير" active={path.startsWith('/admin/analytics')} />}
    </>
  )
}
