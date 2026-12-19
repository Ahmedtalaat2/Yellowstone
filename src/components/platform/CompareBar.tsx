'use client'
import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { readCompare, writeCompare } from './compareStore'

/** Small bar at the bottom while units are picked for comparing. */
export function CompareBar() {
  const lang = useLang()
  const x = tp2(lang).compare
  const path = usePathname() || ''
  const [n, setN] = useState(0)
  useEffect(() => {
    const sync = () => setN(readCompare().length)
    sync()
    window.addEventListener('jx-compare', sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener('jx-compare', sync); window.removeEventListener('storage', sync) }
  }, [])
  if (!n || /\/compare$/.test(path)) return null
  return (
    <div className="pf-cbar" role="region" aria-label={x.title}>
      <b>{x.bar(n)}</b>
      <a className="btn btn-dark" href={lp(lang, '/compare')}>{x.go}</a>
      <button type="button" onClick={() => writeCompare([])} aria-label={tp2(lang).filters.clear}>×</button>
    </div>
  )
}
