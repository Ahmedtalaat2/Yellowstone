'use client'
import React, { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export type AOpt = { v: string; l: string }

/** Dropdown for our own admin screens: looks like the ones in the edit forms. The list floats above tables, so it is never cut off. */
export function AdminSelect({ value, options, onChange, label, placeholder = '—', disabled, className = '' }: {
  value: string; options: AOpt[]; onChange: (v: string) => void; label: string; placeholder?: string; disabled?: boolean; className?: string
}) {
  const id = useId()
  const btn = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const [box, setBox] = useState<React.CSSProperties | null>(null)
  const [at, setAt] = useState(0)
  const open = box !== null
  const current = options.find((o) => o.v === value)

  function show() {
    const r = btn.current!.getBoundingClientRect()
    const h = Math.min(options.length * 44 + 14, 280)
    const up = r.bottom + 6 + h > window.innerHeight && r.top > h
    setAt(Math.max(0, options.findIndex((o) => o.v === value)))
    setBox({ left: r.left, width: r.width, maxHeight: 280, ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }) })
  }
  const close = () => setBox(null)
  const pick = (v: string) => { close(); btn.current?.focus(); if (v !== value) onChange(v) }

  useEffect(() => {
    if (!open) return
    const out = (e: Event) => { if (!btn.current?.contains(e.target as Node) && !list.current?.contains(e.target as Node)) close() }
    document.addEventListener('pointerdown', out)
    window.addEventListener('scroll', out, true)
    window.addEventListener('resize', close)
    return () => { document.removeEventListener('pointerdown', out); window.removeEventListener('scroll', out, true); window.removeEventListener('resize', close) }
  }, [open])

  function onKey(e: React.KeyboardEvent) {
    if (!open) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show() }
      return
    }
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() }
    else if (e.key === 'Tab') close()
    else if (e.key === 'ArrowDown') { e.preventDefault(); setAt((i) => Math.min(options.length - 1, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAt((i) => Math.max(0, i - 1)) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (options[at]) pick(options[at].v) }
  }

  return (
    <>
      <button ref={btn} type="button" role="combobox" className={`ys-sel ${className}`} disabled={disabled} aria-label={label} aria-haspopup="listbox"
        aria-expanded={open} aria-controls={open ? id : undefined} aria-activedescendant={open ? `${id}-${at}` : undefined}
        onClick={() => (open ? close() : show())} onKeyDown={onKey}>
        <span className={current ? '' : 'ph'}>{current?.l || placeholder}</span>
        <svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1 1.5 6 6.5 11 1.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      {open && createPortal(
        <ul ref={list} id={id} role="listbox" aria-label={label} className="ys-sel-menu" style={box!}>
          {options.map((o, i) => (
            <li key={o.v} id={`${id}-${i}`} role="option" aria-selected={o.v === value} className={i === at ? 'at' : ''} onPointerEnter={() => setAt(i)} onClick={() => pick(o.v)}>{o.l}</li>
          ))}
        </ul>,
        document.body,
      )}
    </>
  )
}
