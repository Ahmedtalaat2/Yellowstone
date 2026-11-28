'use client'
import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth, useNav } from '@payloadcms/ui'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHouse, faBuilding, faUserGroup, faPlus, faBars } from '@fortawesome/free-solid-svg-icons'
import { has } from '../../access'

/** Bottom tab bar for phones (hidden on desktop by CSS). Wraps the whole admin as a provider. */
export function MobileBar({ children }: { children?: React.ReactNode }) {
  const path = usePathname() || ''
  const { user } = useAuth()
  const { navOpen, setNavOpen } = useNav()
  const u = user as any
  const inAdmin = path.startsWith('/admin') && !/\/admin\/(login|logout|forgot|reset|create-first-user)/.test(path)
  if (!u || !inAdmin) return <>{children}</>

  const canProjects = has(u, 'projects')
  const canLeads = has(u, 'leads_all', 'leads_own')
  const is = (p: string) => (p === '/admin' ? path === '/admin' || path === '/admin/' : path.startsWith(p))

  const items = [
    { href: '/admin', label: 'الرئيسية', icon: faHouse, show: true },
    { href: '/admin/collections/leads', label: 'الليدز', icon: faUserGroup, show: canLeads },
    { href: '/admin/collections/projects/create', label: 'جديد', icon: faPlus, show: canProjects, fab: true },
    { href: '/admin/collections/projects', label: 'المشاريع', icon: faBuilding, show: canProjects },
  ].filter((i) => i.show)

  return (
    <>
      {children}
      <nav className="ys-mbar" aria-label="تنقل سريع">
        {items.map((i) => (
          <Link key={i.href} href={i.href} prefetch={false} className={`${i.fab ? 'fab' : ''}${!i.fab && is(i.href) ? ' on' : ''}`} onClick={() => setNavOpen(false)}>
            <span className="ic"><FontAwesomeIcon icon={i.icon} /></span>
            <span className="lb">{i.label}</span>
          </Link>
        ))}
        <button type="button" className={navOpen ? 'on' : ''} onClick={() => setNavOpen(!navOpen)} aria-label="القائمة">
          <span className="ic"><FontAwesomeIcon icon={faBars} /></span>
          <span className="lb">القائمة</span>
        </button>
      </nav>
    </>
  )
}
