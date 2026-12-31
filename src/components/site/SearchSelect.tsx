'use client'
import { useEffect, useId, useRef, useState } from 'react'
import { matchOptions } from '@/lib/fold'
import { IcCheck, IcChevron } from './Icons'
import type { FOpt } from './FormSelect'

/** A dropdown the visitor can type in: the list narrows to the matching names. Submits like FormSelect (hidden input). */
export function SearchSelect({ name, label, options, none, defaultValue = '', className = '', id, onChange }: {
  name: string; label: string; options: FOpt[]; none: string; defaultValue?: string; className?: string; id?: string; onChange?: (v: string) => void
}) {
  const uid = useId()
  const lid = `${uid}-list`
  const [open, setOpen] = useState(false)
  const [val, setVal] = useState(defaultValue)
  const [typed, setTyped] = useState<string | null>(null)
  const [at, setAt] = useState(-1)
  const ref = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const current = val ? options.find((o) => o.v === val)?.l ?? '' : ''
  const hits = matchOptions(options, typed ?? '')

  const show = () => { if (!open) { setOpen(true); setAt(-1) } }
  // leaving without a pick keeps the last choice; an emptied box clears it
  const close = () => { if (typed !== null && !typed.trim()) { setVal(''); onChange?.('') } setOpen(false); setTyped(null); setAt(-1) }
  const pick = (v: string) => { setVal(v); onChange?.(v); setOpen(false); setTyped(null); setAt(-1) }

  useEffect(() => { if (open && at >= 0) list.current?.children[at]?.scrollIntoView({ block: 'nearest' }) }, [open, at])

  function onKey(e: React.KeyboardEvent) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) return show()
      setAt((i) => (e.key === 'ArrowDown' ? Math.min(hits.length - 1, i + 1) : Math.max(0, i - 1)))
    } else if (e.key === 'Escape' && open) { e.preventDefault(); setTyped(null); setOpen(false) }
    else if (e.key === 'Enter' && open) { e.preventDefault(); const o = hits[at >= 0 ? at : 0]; if (o && (at >= 0 || typed?.trim())) pick(o.v); else close() }
  }

  return (
    <div ref={ref} className={`fsel fsel-find dd${open ? ' open' : ''} ${className}`} onBlur={(e) => { if (!ref.current?.contains(e.relatedTarget as Node)) close() }}>
      <input type="text" id={id} className="fsel-in" role="combobox" aria-label={label} aria-expanded={open} aria-controls={lid} aria-autocomplete="list"
        aria-activedescendant={open && at >= 0 ? `${lid}-${at}` : undefined} autoComplete="off" spellCheck={false} placeholder={label} value={typed ?? current}
        onFocus={(e) => e.currentTarget.select()} onClick={show} onKeyDown={onKey}
        onChange={(e) => { setTyped(e.target.value); setOpen(true); setAt(-1) }} />
      <IcChevron className="dd-chev" />
      <input type="hidden" name={name} value={val} />
      <ul ref={list} id={lid} className="dd-menu fsel-menu" role="listbox" aria-label={label} onPointerDown={(e) => { if (e.pointerType === 'mouse') e.preventDefault() }}>
        {hits.map((o, i) => (
          <li key={o.v} id={`${lid}-${i}`} role="option" aria-selected={o.v === val} className={i === at ? 'at' : ''} tabIndex={-1} onClick={() => pick(o.v)}>
            <span>{o.l}</span>
            <IcCheck className="dd-ok" />
          </li>
        ))}
        {!hits.length && <li className="fsel-none" aria-disabled="true">{none}</li>}
      </ul>
    </div>
  )
}
