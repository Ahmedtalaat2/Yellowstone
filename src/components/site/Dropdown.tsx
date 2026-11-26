'use client'
import { useEffect, useRef, useState } from 'react'

export type Opt = { v: string; l: string }

/** Styled select replacement: white panel, roomy options, keyboard + outside-click close. */
export function Dropdown({ name, label, options }: { name: string; label: string; options: Opt[] }) {
  const [open, setOpen] = useState(false)
  const [val, setVal] = useState(options[0]?.v ?? '')
  const ref = useRef<HTMLDivElement>(null)
  const current = options.find((o) => o.v === val) ?? options[0]

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  return (
    <div ref={ref} className={`s-cell dd${open ? ' open' : ''}`}>
      <span className="s-label sr-only" id={`${name}-l`}>{label}</span>
      <button type="button" className="dd-btn" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={`${name}-l`} onClick={() => setOpen(!open)}>
        <span className={`dd-val${val === '' ? ' ph' : ''}`}>{val === '' ? label : current?.l}</span>
        <svg className="dd-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <input type="hidden" name={name} value={val} />
      <ul className="dd-menu" role="listbox" aria-labelledby={`${name}-l`}>
        {options.map((o) => (
          <li key={o.v} role="option" aria-selected={o.v === val} data-v={o.v} tabIndex={0}
            onClick={() => { setVal(o.v); setOpen(false) }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setVal(o.v); setOpen(false) } }}>
            <span>{o.l}</span>
            <svg className="dd-ok" viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>
          </li>
        ))}
      </ul>
    </div>
  )
}
