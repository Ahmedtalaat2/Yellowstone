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
export function LoginSheet({ title, email: known = '', onClose, onDone }: { title?: string; email?: string; onClose: () => void; onDone: (m: Member) => void }) {
  const lang = useLang()
  const x = tp2(lang).acct
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState(known)
  const [code, setCode] = useState('')
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [off, setOff] = useState('')
  const providers = useRef<Promise<{ google?: boolean; apple?: boolean }> | null>(null)
  const [needTick, setNeedTick] = useState(false)
  const bg = useRef<HTMLDivElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null
    // on a touch screen the keyboard would jump up over the Google / Apple buttons, so only a mouse user gets the field focused
    if (window.matchMedia('(pointer: coarse)').matches) box.current?.focus()
    else first.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; prev?.focus?.() }
  }, [onClose])
  useEffect(() => { if (step === 'code') first.current?.focus() }, [step])
  // iPhone: the keyboard covers the page without resizing it, so the window follows the part that is really visible
  useEffect(() => {
    const vv = window.visualViewport
    if (!vv) return
    const fit = () => { const s = bg.current?.style; if (s) { s.top = `${vv.offsetTop}px`; s.height = `${vv.height}px` } }
    fit()
    vv.addEventListener('resize', fit)
    vv.addEventListener('scroll', fit)
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit) }
  }, [])
  // both buttons always show; one whose keys are not in the admin yet says so instead of sending people to a dead end
  useEffect(() => { providers.current = fetch('/api/members/providers').then((r) => r.json()).catch(() => ({})) }, [])
  const goQuick = async (p: 'google' | 'apple') => {
    setOff('')
    const on = await providers.current
    if (!on?.[p]) {
      const other = p === 'apple' && on?.google
      return setOff(lang === 'en'
        ? `${p === 'apple' ? 'Apple' : 'Google'} sign-in is not available yet. Use ${other ? 'Google or ' : ''}your e-mail.`
        : `الدخول بحساب ${p === 'apple' ? 'أبل' : 'جوجل'} غير متاح حالياً. استخدم ${other ? 'جوجل أو ' : ''}بريدك الإلكتروني.`)
    }
    let vid = ''
    try { vid = localStorage.getItem('ys-vid') || '' } catch {}
    const back = `${location.pathname}${location.search}`
    location.href = `/api/members/oauth-start?${new URLSearchParams({ p, back, vid, lang })}`
  }

  const sendCode = async (e?: React.FormEvent) => {
    e?.preventDefault()
    setErr('')
    if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email.trim())) return setErr(x.errEmail)
    // no code goes out without the tick: close the keyboard and point at the box, so nobody waits for a mail that was never sent
    if (!consent) { first.current?.blur(); setNeedTick(true); return setErr(x.errConsent) }
    setBusy(true)
    try {
      const r = await fetch('/api/members/otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: email.trim(), lang }) })
      if (r.status === 429) setErr(x.errMany)
      else if (r.status === 502) setErr(x.errMail)
      else if (!r.ok) setErr(r.status === 400 ? x.errEmail : x.errMail)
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
    <div className="pf-sheet-bg" ref={bg} onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="pf-sheet pf-login" role="dialog" aria-modal="true" aria-labelledby="pf-sheet-t" ref={box} tabIndex={-1}>
        <div className="pf-login-art" aria-hidden="true"><i /><i /><i /></div>
        <div className="pf-login-in">
        <button type="button" className="pf-sheet-x" onClick={onClose} aria-label={x.close}>×</button>
        <div className="pf-login-logo" aria-hidden="true" dir="ltr"><b>JISRIX</b><span>REAL ESTATE</span></div>
        <h2 id="pf-sheet-t">{title || (lang === 'en' ? 'Welcome to Jisrix' : 'أهلاً بك في جسركس')}</h2>
        {step === 'code' && <p className="muted">{x.codeSent(email.trim())}</p>}
        {step === 'email' && (
          <>
            <div className="pf-quick">
              <button type="button" className="pf-quick-btn" onClick={() => goQuick('google')} aria-label={lang === 'en' ? 'Continue with Google' : 'الدخول بحساب جوجل'}>
                <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>
                <span>Google</span>
              </button>
              <button type="button" className="pf-quick-btn" onClick={() => goQuick('apple')} aria-label={lang === 'en' ? 'Continue with Apple' : 'الدخول بحساب أبل'}>
                <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="currentColor"><path d="M16.37 12.6c-.02-2.13 1.74-3.15 1.82-3.2-1-1.45-2.54-1.65-3.08-1.67-1.31-.13-2.56.77-3.22.77-.67 0-1.69-.75-2.78-.73-1.43.02-2.75.83-3.48 2.11-1.49 2.58-.38 6.39 1.07 8.48.71 1.02 1.55 2.17 2.65 2.13 1.07-.04 1.47-.69 2.76-.69 1.28 0 1.65.69 2.77.67 1.15-.02 1.87-1.04 2.57-2.07.81-1.18 1.14-2.33 1.16-2.39-.03-.01-2.22-.85-2.24-3.41zM14.26 6.35c.59-.71.98-1.7.87-2.69-.85.03-1.87.56-2.48 1.27-.55.63-1.03 1.64-.9 2.61.95.07 1.92-.48 2.51-1.19z"/></svg>
                <span>Apple</span>
              </button>
            </div>
            {off && <p className="pf-quick-off" role="status">{off}</p>}
            <div className="pf-or"><span>{lang === 'en' ? 'Or' : 'أو'}</span></div>
          </>
        )}
        {step === 'email' ? (
          <form onSubmit={sendCode} noValidate>
            <label className="pf-field"><span>{x.email}</span>
              <input ref={first} type="email" inputMode="email" autoComplete="email" dir="ltr" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className={`pf-check${needTick ? ' need' : ''}`}><input type="checkbox" checked={consent} aria-invalid={needTick} onChange={(e) => { setConsent(e.target.checked); setNeedTick(false); setErr('') }} /> <span>{x.consent}</span></label>
            {err && <p className="pf-err" role="alert">{err}</p>}
            <button className="btn btn-dark btn-block" type="submit" disabled={busy}>{busy ? '…' : x.send}</button>
            <p className="pf-login-note">{lang === 'en' ? 'By continuing you accept our ' : 'بالمتابعة أنت توافق على '}<a href={lp(lang, '/privacy')} target="_blank">{x.privacy}</a></p>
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
    </div>
  )
}
