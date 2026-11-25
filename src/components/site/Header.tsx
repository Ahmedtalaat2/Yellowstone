'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { Logo } from './Logo'
import { IcMenu, IcWhatsApp } from './Icons'
import { waLink } from '@/lib/format'

const links = [
  { href: '/', label: 'الرئيسية' },
  { href: '/projects', label: 'المشاريع' },
  { href: '/projects?status=offplan', label: 'على الخارطة' },
  { href: '/projects?status=ready', label: 'جاهز للسكن' },
  { href: '/areas', label: 'المناطق' },
  { href: '/developers', label: 'المطوّرون' },
  { href: '/blog', label: 'المدونة' },
  { href: '/contact', label: 'تواصل معنا' },
]

export function Header({ whatsapp, transparent = false }: { whatsapp?: string | null; transparent?: boolean }) {
  const [open, setOpen] = useState(false)
  const path = usePathname()
  return (
    <header className={`header${transparent ? ' transparent' : ''}`}>
      <div className="container header-in">
        <Logo />
        <nav className="nav" aria-label="القائمة الرئيسية">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={path === l.href ? 'active' : ''}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="header-cta">
          <Link href="/contact" className="btn btn-ghost">احجز استشارة</Link>
          <a href={waLink(whatsapp, 'مرحباً، أرغب في الاستفسار عن مشاريعكم')} className="btn btn-wa" target="_blank" rel="noopener">
            <IcWhatsApp /> <span>واتساب</span>
          </a>
          <button className="menu-btn" aria-label="القائمة" aria-expanded={open} onClick={() => setOpen(!open)}>
            <IcMenu />
          </button>
        </div>
      </div>
      <nav className={`mobile-nav${open ? ' open' : ''}`} aria-label="قائمة الموبايل">
        {links.map((l) => (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
