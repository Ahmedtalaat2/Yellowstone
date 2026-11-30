'use client'
import React from 'react'
import { useAuth, useNav } from '@payloadcms/ui'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faAnglesLeft, faAnglesRight, faArrowRightFromBracket } from '@fortawesome/free-solid-svg-icons'
import { useT } from './useT'

/** Switch the whole admin (screens + content) between Arabic and English. */
export function switchLang(to: 'ar' | 'en') {
  try {
    document.cookie = `payload-lng=${to}; path=/; max-age=31536000; samesite=lax`
  } catch {}
  const url = new URL(window.location.href)
  url.searchParams.set('locale', to)
  window.location.href = url.toString()
}

/** Bottom of the sidebar: language, fold the menu, who is logged in, log out. */
export function NavFooter() {
  const { user } = useAuth() as { user: any }
  const { navOpen, setNavOpen } = useNav()
  const { lang, T } = useT()
  const name = user?.name || user?.username || user?.email?.split('@')[0] || ''
  const role = user?.role === 'admin' ? T('مدير') : T('موظف')
  const rtl = lang === 'ar'
  return (
    <div className="ys-navfoot">
      <div className="ys-lang" role="group" aria-label={T('اللغة')}>
        <button type="button" className={lang === 'ar' ? 'on' : ''} aria-pressed={lang === 'ar'} onClick={() => lang !== 'ar' && switchLang('ar')}>ع<span className="ys-lang-l">ربي</span></button>
        <button type="button" className={lang === 'en' ? 'on' : ''} aria-pressed={lang === 'en'} onClick={() => lang !== 'en' && switchLang('en')}>EN<span className="ys-lang-l">GLISH</span></button>
      </div>
      <button type="button" className="ys-fold" onClick={() => setNavOpen(!navOpen)} title={navOpen ? T('طي القائمة') : T('فتح القائمة')}>
        <FontAwesomeIcon icon={navOpen === rtl ? faAnglesRight : faAnglesLeft} />
        <span className="ys-navfoot-l">{T('طي القائمة')}</span>
      </button>
      <div className="ys-me">
        <a href="/admin/account" className="ys-me-main" title={T('حسابي')}>
          <span className="ys-me-av" aria-hidden="true">{(name || '?').slice(0, 1).toUpperCase()}</span>
          <span className="ys-navfoot-l ys-me-txt"><b>{name}</b><small>{role}</small></span>
        </a>
        <a href="/admin/logout" className="ys-me-out" title={T('تسجيل الخروج')} aria-label={T('تسجيل الخروج')}>
          <FontAwesomeIcon icon={faArrowRightFromBracket} flip={rtl ? 'horizontal' : undefined} />
        </a>
      </div>
    </div>
  )
}
