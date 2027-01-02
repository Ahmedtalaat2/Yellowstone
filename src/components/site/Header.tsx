'use client'
import { tp2 } from '@/lib/i18n-platform'
import Link from 'next/link'
import { usePublicPath } from './usePublicPath'
import { useEffect, useState } from 'react'
import { Logo } from './Logo'
import { IcChevron, IcMenu } from './Icons'
import { AccountLink, AccountRow } from '../platform/AccountLink'
import { NotifBell } from '../platform/NotifBell'

import { lp, switchPath, t, type Lang } from '@/lib/i18n'

type NavLink = { href: string; label: string }
type NavItem = NavLink & { kids?: NavLink[] }

// Few top items; the rest sit in small drop-down menus (Ahmed 2026-12-20: too many sections).
const navItems = (lang: Lang): NavItem[] => {
  const n = t(lang).nav
  const p = tp2(lang)
  const L = (href: string, label: string): NavLink => ({ href: lp(lang, href), label })
  return [
    L('/', n.home),
    { ...L('/projects', n.properties), kids: [L('/projects', n.projects), L('/properties', n.units), L('/projects?status=offplan', n.offplan), L('/projects?status=ready', n.ready), L('/find', lang === 'en' ? 'Help me choose' : 'ساعدني أختار'), L('/valuation', lang === 'en' ? 'What is my home worth?' : 'بيتك يسوى كام')] },
    L('/market', n.market),
    { ...L('/areas', n.explore), kids: [L('/areas', n.areas), L('/developers', n.developers), L('/map', p.map.nav)] },
    L('/blog', n.blog),
    { ...L('/about', n.company), kids: [L('/about', n.about), L('/contact', n.contact)] },
  ]
}

/** Small flag pictures (emoji flags don't show on Windows). */
const FlagUK = () => (
  <svg className="flag" viewBox="0 0 60 30" aria-hidden="true">
    <clipPath id="fuk-s"><path d="M0,0 v30 h60 v-30 z" /></clipPath>
    <clipPath id="fuk-t"><path d="M30,15 h30 v15 z v15 h-30 z h-30 v-15 z v-15 h30 z" /></clipPath>
    <g clipPath="url(#fuk-s)">
      <path d="M0,0 v30 h60 v-30 z" fill="#012169" />
      <path d="M0,0 L60,30 M60,0 L0,30" stroke="#fff" strokeWidth="6" />
      <path d="M0,0 L60,30 M60,0 L0,30" clipPath="url(#fuk-t)" stroke="#C8102E" strokeWidth="4" />
      <path d="M30,0 v30 M0,15 h60" stroke="#fff" strokeWidth="10" />
      <path d="M30,0 v30 M0,15 h60" stroke="#C8102E" strokeWidth="6" />
    </g>
  </svg>
)
const FlagUAE = () => (
  <svg className="flag" viewBox="0 0 12 6" aria-hidden="true">
    <rect width="12" height="2" fill="#00732F" /><rect y="2" width="12" height="2" fill="#fff" /><rect y="4" width="12" height="2" fill="#000" /><rect width="3" height="6" fill="#FF0000" />
  </svg>
)

export function Header({ transparent = false, lang = 'ar' }: { whatsapp?: string | null; transparent?: boolean; lang?: Lang }) {
  const items = navItems(lang)
  const isOn = (l: NavLink) => path === l.href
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
          {items.map((it) =>
            it.kids ? (
              <div key={it.href} className={`nav-dd${it.kids.some(isOn) ? ' active' : ''}`}>
                <button type="button" className="nav-dd-btn" aria-haspopup="true">{it.label}<IcChevron className="nav-dd-chev" /></button>
                <div className="nav-dd-menu">
                  {it.kids.map((k) => <Link key={k.href} href={k.href} className={isOn(k) ? 'active' : ''}>{k.label}</Link>)}
                </div>
              </div>
            ) : (
              <Link key={it.href} href={it.href} className={isOn(it) ? 'active' : ''}>{it.label}</Link>
            ),
          )}
        </nav>
        <div className="header-cta">
          <a href={switchPath(path, other)} onClick={(e) => { e.currentTarget.href = switchPath(path, other) + window.location.search }} className="lang-btn" hrefLang={other} lang={other} aria-label={n.switchLabel}>{other === 'en' ? <FlagUK /> : <FlagUAE />}<span className="lb-long">{n.switchTo}</span></a>
          <NotifBell />
          <AccountLink />
          <button className="menu-btn" aria-label={n.menu} aria-expanded={open} onClick={() => setOpen(!open)}>
            <IcMenu />
          </button>
        </div>
      </div>
      <nav className={`mobile-nav${open ? ' open' : ''}`} aria-label={n.mobile}>
        <AccountRow onGo={() => setOpen(false)} />
        {items.map((it) =>
          it.kids ? (
            <div key={it.href} className="mobile-group">
              <span className="mobile-group-t">{it.label}</span>
              {it.kids.map((k) => <Link key={k.href} href={k.href} onClick={() => setOpen(false)}>{k.label}</Link>)}
            </div>
          ) : (
            <Link key={it.href} href={it.href} onClick={() => setOpen(false)}>{it.label}</Link>
          ),
        )}
      </nav>
    </header>
  )
}
