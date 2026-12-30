'use client'
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth, useNav } from '@payloadcms/ui'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHouse, faBuilding, faInbox, faPlus, faBars, faHouseChimney, faNewspaper, faXmark, faMapLocationDot, faUserTie } from '@fortawesome/free-solid-svg-icons'
import { has } from '../../access'
import { useT } from './useT'

/** Bottom tab bar for phones (hidden on desktop by CSS). The middle button opens a quick "add" sheet. */
export function MobileBar({ children }: { children?: React.ReactNode }) {
  const path = usePathname() || ''
  const { user } = useAuth()
  const { navOpen, setNavOpen } = useNav()
  const [sheet, setSheet] = useState(false)
  const { T } = useT()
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
  // Phones and tablets: menu links open like ordinary links (a real page load), and light up at once.
  // Stopping the click here keeps the in-page router out of it; the browser then follows the href itself.
  useEffect(() => {
    const touch = window.matchMedia('(max-width: 1024px), (pointer: coarse)')
    const clear = () => document.querySelectorAll('.is-going').forEach((el) => el.classList.remove('is-going'))
    const go = (e: MouseEvent) => {
      if (!touch.matches || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = (e.target as Element | null)?.closest?.('.nav a[href], .ys-mbar a[href], .ys-sheet a[href]')
      if (!link) return
      e.stopPropagation()
      clear()
      link.classList.add('is-going')
      setTimeout(() => link.classList.remove('is-going'), 8000) // e.g. they chose to stay on unsaved changes
    }
    window.addEventListener('click', go, true)
    window.addEventListener('pageshow', clear) // coming back with the back button
    return () => { window.removeEventListener('click', go, true); window.removeEventListener('pageshow', clear) }
  }, [])
  const u = user as any
  const inAdmin = path.startsWith('/admin') && !/\/admin\/(login|logout|forgot|reset|create-first-user)/.test(path)
  if (!u || !inAdmin) return <>{children}</>

  const canProjects = has(u, 'projects')
  const canLeads = has(u, 'leads_all', 'leads_own')
  const is = (p: string) => (p === '/admin' ? path === '/admin' || path === '/admin/' : path.startsWith(p))
  const adds = [
    { href: '/admin/collections/projects/create', label: T('مشروع جديد'), icon: faBuilding, show: canProjects },
    { href: '/admin/collections/posts/create', label: T('مقال جديد'), icon: faNewspaper, show: has(u, 'posts') },
    { href: '/admin/collections/properties/create', label: T('وحدة جديدة'), icon: faHouseChimney, show: canProjects },
    { href: '/admin/collections/areas/create', label: T('منطقة جديدة'), icon: faMapLocationDot, show: has(u, 'catalog') },
    { href: '/admin/collections/brokers/create', label: T('عضو فريق جديد'), icon: faUserTie, show: has(u, 'settings') },
  ].filter((a) => a.show)

  return (
    <>
      {children}
      {sheet && <button type="button" className="ys-sheet-bg" aria-label={T('إغلاق')} onClick={() => setSheet(false)} />}
      {sheet && (
        <div className="ys-sheet" role="dialog" aria-label={T('إضافة جديد')}>
          <div className="ys-sheet-head"><b>{T('إضافة جديد')}</b><button type="button" onClick={() => setSheet(false)} aria-label={T('إغلاق')}><FontAwesomeIcon icon={faXmark} /></button></div>
          {adds.map((a) => (
            <Link key={a.href} href={a.href} prefetch={false} className="ys-sheet-item" onClick={() => setSheet(false)}>
              <span className="ic"><FontAwesomeIcon icon={a.icon} /></span>{a.label}
            </Link>
          ))}
        </div>
      )}
      <nav className="ys-mbar" aria-label={T('تنقل سريع')}>
        <Link href="/admin" prefetch={false} className={is('/admin') ? 'on' : ''} onClick={() => setNavOpen(false)}>
          <span className="ic"><FontAwesomeIcon icon={faHouse} /></span><span className="lb">{T('الرئيسية')}</span>
        </Link>
        {canLeads && (
          <Link href="/admin/collections/leads" prefetch={false} className={is('/admin/collections/leads') ? 'on' : ''} onClick={() => setNavOpen(false)}>
            <span className="ic"><FontAwesomeIcon icon={faInbox} /></span><span className="lb">{T('العملاء')}</span>
          </Link>
        )}
        {adds.length > 0 && (
          <button type="button" className="fab" aria-label={T('إضافة جديد')} aria-expanded={sheet} onClick={() => { setNavOpen(false); setSheet(!sheet) }}>
            <span className="ic"><FontAwesomeIcon icon={sheet ? faXmark : faPlus} /></span><span className="lb">{T('إضافة')}</span>
          </button>
        )}
        {canProjects && (
          <Link href="/admin/collections/projects" prefetch={false} className={/^\/admin\/collections\/(projects|properties|areas|developers)/.test(path) ? 'on' : ''} onClick={() => setNavOpen(false)}>
            <span className="ic"><FontAwesomeIcon icon={faBuilding} /></span><span className="lb">{T('العقارات')}</span>
          </Link>
        )}
        <button type="button" className={navOpen ? 'on' : ''} onClick={() => { setSheet(false); setNavOpen(!navOpen) }} aria-label={T('القائمة')}>
          <span className="ic"><FontAwesomeIcon icon={faBars} /></span><span className="lb">{T('القائمة')}</span>
        </button>
      </nav>
    </>
  )
}
