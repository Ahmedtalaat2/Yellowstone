'use client'
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'

/** Small privacy note at the bottom (not a pop-up, never blocks the page). Shown once per browser. */
export function PrivacyBar() {
  const lang = useLang()
  const x = tp2(lang).privacyBar
  const [show, setShow] = useState(false)
  useEffect(() => { try { setShow(!localStorage.getItem('jx-privacy')) } catch {} }, [])
  // the chat and WhatsApp buttons sit above the bar on phones, whatever its height
  const bar = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = bar.current, root = document.documentElement
    if (!show || !el) return
    const ro = new ResizeObserver(() => root.style.setProperty('--privacy-h', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => { ro.disconnect(); root.style.removeProperty('--privacy-h') }
  }, [show])
  if (!show) return null
  return (
    <div ref={bar} className="pf-privacy" role="region" aria-label={x.more}>
      <span>{x.text} <a href={lp(lang, '/privacy')}>{x.more}</a></span>
      <button type="button" onClick={() => { try { localStorage.setItem('jx-privacy', '1') } catch {} setShow(false) }}>{x.ok}</button>
    </div>
  )
}
