'use client'
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import type { Member } from './MemberProvider'

/**
 * Small sign-in window: e-mail → 6-digit code. Opens over the page and closes back to the same place,
 * so a ❤️ tapped before signing in is saved right after (no page change, no lost context).
 */
export function LoginSheet({ title, sub, email: known = '', onClose, onDone }: { title?: string; sub?: string; email?: string; onClose: () => void; onDone: (m: Member) => void }) {
  const lang = useLang()
  const x = tp2(lang).acct
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState(known)
  const [code, setCode] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    first.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.() }
  }, [onClose])
  useEffect(() => { if (step === 'code') first.current?.focus() }, [step])

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setErr('')
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.trim())) return setErr(x.errEmail)
    if (!consent) return setErr(x.errConsent)
    setBusy(true)
    try {
      const r = await fetch('/api/members/otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), lang }) })
      if (r.status === 429) setErr(x.errMany)
      else if (r.status === 502) setErr(x.errMail)
      else if (!r.ok) setErr(x.errEmail)
      else { setStep('code'); setCode('') }
    } catch { setErr(x.errNet) }
    setBusy(false)
  }

  const verify = async (value = code) => {
    setErr('')
    if (value.length !== 6) return
    setBusy(true)
    let visitor = ''
    try { visitor = localStorage.getItem('ys-vid') || '' } catch {}
    try {
      const r = await fetch('/api/members/verify', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), code: value, visitor, consent }) })
      const d = await r.json().catch(() => ({}))
      if (r.ok && d.member) return onDone(d.member)
      setErr(r.status === 429 ? x.errMany : d.error === 'expired' ? x.errExpired : x.errCode)
    } catch { setErr(x.errNet) }
    setBusy(false)
  }

  return (
    <div className="pf-sheet-bg" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="pf-sheet" role="dialog" aria-modal="true" aria-labelledby="pf-sheet-t" ref={box}>
        <button type="button" className="pf-sheet-x" onClick={onClose} aria-label={x.close}>×</button>
        <h2 id="pf-sheet-t">{title || x.title}</h2>
        <p className="muted">{step === 'email' ? sub || x.sub : x.codeSent(email.trim())}</p>
        {step === 'email' ? (
          <form onSubmit={sendCode} noValidate>
            <label className="pf-field"><span>{x.email}</span>
              <input ref={first} type="email" inputMode="email" autoComplete="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="pf-check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} /> <span>{x.consent} · <a href={lp(lang, '/privacy')} target="_blank">{x.privacy}</a></span></label>
            {err && <p className="pf-err" role="alert">{err}</p>}
            <button className="btn btn-dark btn-block" type="submit" disabled={busy}>{busy ? '…' : x.send}</button>
          </form>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); verify() }} noValidate>
            <label className="pf-field"><span>{x.code}</span>
              <input
                ref={first}
                className="pf-otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]*"
                maxLength={6}
                dir="ltr"
                value={code}
                onChange={(e) => { const v = e.target.value.replace(/\D/g, '').slice(0, 6); setCode(v); if (v.length === 6) verify(v) }}
              />
            </label>
            {err && <p className="pf-err" role="alert">{err}</p>}
            <button className="btn btn-dark btn-block" type="submit" disabled={busy || code.length !== 6}>{busy ? '…' : x.verify}</button>
            <p className="muted pf-spam">{x.spam}</p>
            <div className="pf-sheet-links">
              <button type="button" onClick={() => sendCode()} disabled={busy}>{x.resend}</button>
              <button type="button" onClick={() => { setStep('email'); setErr('') }}>{x.change}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
