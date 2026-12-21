'use client'
import React, { useEffect, useState } from 'react'
import { useAuth, useTranslation } from '@payloadcms/ui'

const KEY = 'jx-int-unlock'
const MINUTES = 15

/** Covers the "الربط" tab until the manager types the password again (opens for 15 minutes in this tab). */
export function IntegrationsLock() {
  const { user } = useAuth()
  const { i18n } = useTranslation()
  const ar = i18n.language !== 'en'
  const admin = (user as { role?: string } | null)?.role === 'admin'
  const [open, setOpen] = useState(false)
  const [pw, setPw] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const t = Number(sessionStorage.getItem(KEY) || 0)
    if (t && Date.now() - t < MINUTES * 60e3) setOpen(true)
  }, [])

  const unlock = async () => {
    if (busy || !pw) return
    setBusy(true); setErr('')
    const r = await fetch('/api/users/confirm-password', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: pw }) }).catch(() => null)
    setBusy(false); setPw('')
    if (r?.ok) { sessionStorage.setItem(KEY, String(Date.now())); setOpen(true); return }
    setErr(r?.status === 429 ? (ar ? 'محاولات كتير، استنى شوية.' : 'Too many tries, wait a bit.') : (ar ? 'الباسورد غلط.' : 'Wrong password.'))
  }

  if (open && admin) return <div className="int-lock int-open" />
  return (
    <div className="int-lock int-locked">
      <div className="int-lock-box">
        <div className="int-lock-ic" aria-hidden="true">🔒</div>
        <b>{ar ? 'الربط مقفول' : 'Integrations are locked'}</b>
        {admin ? (
          <div className="int-lock-row">
            <span className="int-lock-in"><input type="password" autoComplete="current-password" placeholder={ar ? 'باسورد المدير' : 'Manager password'} value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); unlock() } }} /></span>
            <button type="button" onClick={unlock} className="int-lock-btn" disabled={busy || !pw}>{ar ? 'افتح' : 'Unlock'}</button>
          </div>
        ) : <p>{ar ? 'للمدير فقط.' : 'Manager only.'}</p>}
        {err && <p className="int-lock-err" role="alert">{err}</p>}
      </div>
    </div>
  )
}
