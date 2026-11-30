'use client'
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth, useNav } from '@payloadcms/ui'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHouse, faBuilding, faInbox, faPlus, faBars, faHouseChimney, faNewspaper, faXmark, faMapLocationDot } from '@fortawesome/free-solid-svg-icons'
import { has } from '../../access'

/** Bottom tab bar for phones (hidden on desktop by CSS). The middle button opens a quick "add" sheet. */
export function MobileBar({ children }: { children?: React.ReactNode }) {
  const path = usePathname() || ''
  const { user } = useAuth()
  const { navOpen, setNavOpen } = useNav()
  const [sheet, setSheet] = useState(false)
  useEffect(() => { setSheet(false) }, [path])
  // computer: a closed sidebar stays as a bar of icons, so its links must stay clickable
  useEffect(() => {
    const wide = window.matchMedia('(min-width: 769px)')
    const fix = () => {
      const nav = document.querySelector('aside.nav')
      if (nav && wide.matches && nav.hasAttribute('inert')) nav.removeAttribute('inert')
    }
    fix()
    const nav = document.querySelector('aside.nav')
    const mo = new MutationObserver(fix)
    if (nav) mo.observe(nav, { attributes: true, attributeFilter: ['inert'] })
    wide.addEventListener('change', fix)
    return () => { mo.disconnect(); wide.removeEventListener('change', fix) }
  }, [path, navOpen])
  const u = user as any
  const inAdmin = path.startsWith('/admin') && !/\/admin\/(login|logout|forgot|reset|create-first-user)/.test(path)
  if (!u || !inAdmin) return <>{children}</>

  const canProjects = has(u, 'projects')
  const canLeads = has(u, 'leads_all', 'leads_own')
  const is = (p: string) => (p === '/admin' ? path === '/admin' || path === '/admin/' : path.startsWith(p))
  const adds = [
    { href: '/admin/collections/projects/create', label: 'مشروع جديد', icon: faBuilding, show: canProjects },
    { href: '/admin/collections/posts/create', label: 'مقال جديد', icon: faNewspaper, show: has(u, 'posts') },
    { href: '/admin/collections/properties/create', label: 'وحدة جديدة', icon: faHouseChimney, show: canProjects },
    { href: '/admin/collections/areas/create', label: 'منطقة جديدة', icon: faMapLocationDot, show: has(u, 'catalog') },
  ].filter((a) => a.show)

  return (
    <>
      {children}
      {sheet && <button type="button" className="ys-sheet-bg" aria-label="إغلاق" onClick={() => setSheet(false)} />}
      {sheet && (
        <div className="ys-sheet" role="dialog" aria-label="إضافة جديد">
          <div className="ys-sheet-head"><b>إضافة جديد</b><button type="button" onClick={() => setSheet(false)} aria-label="إغلاق"><FontAwesomeIcon icon={faXmark} /></button></div>
          {adds.map((a) => (
            <Link key={a.href} href={a.href} prefetch={false} className="ys-sheet-item" onClick={() => setSheet(false)}>
              <span className="ic"><FontAwesomeIcon icon={a.icon} /></span>{a.label}
            </Link>
          ))}
        </div>
      )}
      <nav className="ys-mbar" aria-label="تنقل سريع">
        <Link href="/admin" prefetch={false} className={is('/admin') ? 'on' : ''} onClick={() => setNavOpen(false)}>
          <span className="ic"><FontAwesomeIcon icon={faHouse} /></span><span className="lb">الرئيسية</span>
        </Link>
        {canLeads && (
          <Link href="/admin/collections/leads" prefetch={false} className={is('/admin/collections/leads') ? 'on' : ''} onClick={() => setNavOpen(false)}>
            <span className="ic"><FontAwesomeIcon icon={faInbox} /></span><span className="lb">العملاء</span>
          </Link>
        )}
        {adds.length > 0 && (
          <button type="button" className="fab" aria-label="إضافة جديد" aria-expanded={sheet} onClick={() => { setNavOpen(false); setSheet(!sheet) }}>
            <span className="ic"><FontAwesomeIcon icon={sheet ? faXmark : faPlus} /></span><span className="lb">إضافة</span>
          </button>
        )}
        {canProjects && (
          <Link href="/admin/collections/projects" prefetch={false} className={is('/admin/collections/projects') ? 'on' : ''} onClick={() => setNavOpen(false)}>
            <span className="ic"><FontAwesomeIcon icon={faBuilding} /></span><span className="lb">المشاريع</span>
          </Link>
        )}
        <button type="button" className={navOpen ? 'on' : ''} onClick={() => { setSheet(false); setNavOpen(!navOpen) }} aria-label="القائمة">
          <span className="ic"><FontAwesomeIcon icon={faBars} /></span><span className="lb">القائمة</span>
        </button>
      </nav>
    </>
  )
}
