'use client'
import { tp2 } from '@/lib/i18n-platform'
import Link from 'next/link'
import { usePublicPath } from './usePublicPath'
import { useEffect, useState } from 'react'
import { Logo } from './Logo'
import { IcMenu } from './Icons'
import { AccountLink } from '../platform/AccountLink'

import { lp, switchPath, t, type Lang } from '@/lib/i18n'

const navLinks = (lang: Lang) => {
  const n = t(lang).nav
  return [
    { href: '/', label: n.home },
    { href: '/projects', label: n.projects },
    { href: '/properties', label: n.units },
    { href: '/projects?status=offplan', label: n.offplan },
    { href: '/projects?status=ready', label: n.ready },
    { href: '/areas', label: n.areas },
    { href: '/market', label: tp2(lang).market.nav },
    { href: '/map', label: tp2(lang).map.nav },
    { href: '/developers', label: n.developers },
    { href: '/blog', label: n.blog },
    { href: '/about', label: n.about },
    { href: '/contact', label: n.contact },
  ].map((l) => ({ ...l, href: lp(lang, l.href) }))
}

export function Header({ transparent = false, lang = 'ar' }: { whatsapp?: string | null; transparent?: boolean; lang?: Lang }) {
  const links = navLinks(lang)
  const n = t(lang).nav
  const other: Lang = lang === 'en' ? 'ar' : 'en'
  const [open, setOpen] = useState(false)
  const path = usePublicPath()
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 40)
    on(); window.addEventListener('scroll', on, { passive: true })
    return () => window.removeEventListener('scroll', on)
  }, [])
  return (
    <header className={`header${transparent ? ' transparent' : ''}${scrolled || open ? ' scrolled' : ''}`}>
      <div className="container header-in">
        <Logo lang={lang} />
        <nav className="nav" aria-label={n.main}>
          {links.map((l) => (
            <Link key={l.href} href={l.href} className={`${path === l.href ? 'active' : ''}${l.href.includes('?status=') ? ' nav-opt' : ''}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="header-cta">
          <a href={switchPath(path, other)} className="lang-btn" hrefLang={other} lang={other} aria-label={n.switchLabel}><span className="lb-long">{n.switchTo}</span><span className="lb-short">{lang === 'en' ? 'ع' : 'EN'}</span></a>
          <AccountLink />
          <Link href={lp(lang, '/contact')} className="btn btn-ghost">{n.book}</Link>
          <button className="menu-btn" aria-label={n.menu} aria-expanded={open} onClick={() => setOpen(!open)}>
            <IcMenu />
          </button>
        </div>
      </div>
      <nav className={`mobile-nav${open ? ' open' : ''}`} aria-label={n.mobile}>
        {links.map((l) => (
          <Link key={l.href} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </Link>
        ))}
      </nav>
    </header>
  )
}
