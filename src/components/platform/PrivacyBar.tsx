'use client'
import { useEffect, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'

/** Small privacy note at the bottom (not a pop-up, never blocks the page). Shown once per browser. */
export function PrivacyBar() {
  const lang = useLang()
  const x = tp2(lang).privacyBar
  const [show, setShow] = useState(false)
  useEffect(() => { try { setShow(!localStorage.getItem('jx-privacy')) } catch {} }, [])
  if (!show) return null
  return (
    <div className="pf-privacy" role="region" aria-label={x.more}>
      <span>{x.text} <a href={lp(lang, '/privacy')}>{x.more}</a></span>
      <button type="button" onClick={() => { try { localStorage.setItem('jx-privacy', '1') } catch {} setShow(false) }}>{x.ok}</button>
    </div>
  )
}
