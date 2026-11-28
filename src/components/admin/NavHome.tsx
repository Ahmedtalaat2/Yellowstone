'use client'
import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

export function NavHome() {
  const path = usePathname()
  const active = path === '/admin' || path === '/admin/'
  return (
    <Link href="/admin" className={`nav__link ys-nav-home${active ? ' is-active' : ''}`} prefetch={false}>
      {active && <div className="nav__link-indicator" />}
      <span className="nav__link-label">الرئيسية</span>
    </Link>
  )
}
