'use client'
import { useEffect, useRef, useState } from 'react'
import { IcCheck, IcChevron } from './Icons'

export type FOpt = { v: string; l: string }

/**
 * Glass dropdown for forms (replaces the phone's native select sheet).
 * Keeps a hidden input so the form submits exactly like a <select>.
 */
export function FormSelect({ name, label, options, defaultValue = '', className = '', id, onChange }: {
  name: string; label: string; options: FOpt[]; defaultValue?: string; className?: string; id?: string; onChange?: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [val, setVal] = useState(defaultValue)
  const ref = useRef<HTMLDivElement>(null)
  const current = options.find((o) => o.v === val)
  const lid = `${id || name}-l`

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent | TouchEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('touchstart', onDown)
    document.addEventListener('keydown', onKey)
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('touchstart', onDown); document.removeEventListener('keydown', onKey) }
  }, [open])

  const pick = (v: string) => { setVal(v); setOpen(false); onChange?.(v) }

  return (
    <div ref={ref} className={`fsel dd${open ? ' open' : ''} ${className}`}>
      <span className="s-label sr-only" id={lid}>{label}</span>
      <button type="button" id={id} className="dd-btn fsel-btn" aria-haspopup="listbox" aria-expanded={open} aria-labelledby={lid} onClick={() => setOpen(!open)}>
        <span className={`dd-val${current ? '' : ' ph'}`}>{current ? current.l : label}</span>
        <IcChevron className="dd-chev" />
      </button>
      <input type="hidden" name={name} value={val} />
      <ul className="dd-menu fsel-menu" role="listbox" aria-labelledby={lid}>
        {options.map((o) => (
          <li key={o.v} role="option" aria-selected={o.v === val} data-v={o.v} tabIndex={0}
            onClick={() => pick(o.v)}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(o.v) } }}>
            <span>{o.l}</span>
            <IcCheck className="dd-ok" />
          </li>
        ))}
      </ul>
    </div>
  )
}
