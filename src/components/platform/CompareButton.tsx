'use client'
import { useEffect, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { tp2 } from '@/lib/i18n-platform'
import { MAX_COMPARE, readCompare, writeCompare } from './compareStore'

export function CompareButton({ id, className = '' }: { id: number; className?: string }) {
  const x = tp2(useLang()).unit
  const [on, setOn] = useState(false)
  const [full, setFull] = useState(false)
  useEffect(() => {
    const sync = () => { const l = readCompare(); setOn(l.includes(id)); setFull(l.length >= MAX_COMPARE) }
    sync()
    window.addEventListener('jx-compare', sync)
    window.addEventListener('storage', sync)
    return () => { window.removeEventListener('jx-compare', sync); window.removeEventListener('storage', sync) }
  }, [id])
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    const l = readCompare().filter((n) => n !== id)
    writeCompare(on ? l : [...l, id].slice(-MAX_COMPARE))
  }
  return (
    <button type="button" className={`pf-cmp${on ? ' on' : ''} ${className}`} aria-pressed={on} aria-label={on ? x.compared : x.compare} onClick={toggle} title={!on && full ? `${MAX_COMPARE} max` : undefined}>
      <span aria-hidden="true">{on ? '✓' : '⇄'}</span> <span className="t">{on ? x.compared : x.compare}</span>
    </button>
  )
}
