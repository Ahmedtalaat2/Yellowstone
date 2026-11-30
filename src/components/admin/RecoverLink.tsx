'use client'
import React, { useEffect, useState } from 'react'
import { useT } from './useT'

/** Under the admin login: "use another way" opens a single GitHub-key box that signs the manager in. */
export function RecoverLink() {
  const [open, setOpen] = useState(false)
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const { T } = useT()

  // key mode: hide the username/password form so only the key box shows
  useEffect(() => {
    document.body.classList.toggle('ys-key-mode', open)
    return () => document.body.classList.remove('ys-key-mode')
  }, [open])

  async function go(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErr('')
    try {
      const r = await fetch('/api/users/github-login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
      const d = await r.json().catch(() => ({}))
      if (!r.ok) throw new Error(d.message || T('حصلت مشكلة، جرّب تاني.'))
      window.location.href = '/admin/account'
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }

  if (!open)
    return (
      <p style={{ textAlign: 'center', marginTop: 20 }}>
        <button type="button" onClick={() => setOpen(true)} style={{ background: 'none', border: 0, padding: 0, color: 'var(--ys-ink, #0D1411)', textDecoration: 'underline', cursor: 'pointer', fontSize: 14 }}
          >{T('استخدم طريقة أخرى')}</button>
      </p>
    )

  return (
    <form onSubmit={go} style={{ marginTop: 8 }}>
      <label htmlFor="ys-gh-token" style={{ display: 'block', fontWeight: 600, marginBottom: 8 }}
          >{T('مفتاح جيت هاب (API)')}</label>
      <input
        id="ys-gh-token"
        type="password"
        autoComplete="off"
        autoFocus
        placeholder="github_pat_…"
        value={token}
        onChange={(e) => setToken(e.target.value)}
        style={{ width: '100%', boxSizing: 'border-box', padding: '12px 14px', border: '1px solid #D9DCDB', borderRadius: 10, fontSize: 15, direction: 'ltr' }}
      />
      {err ? <p role="alert" style={{ color: '#B42318', margin: '10px 0 0' }}>{err}</p> : null}
      <button
        type="submit"
        disabled={busy || !token.trim()}
        style={{ width: '100%', marginTop: 12, padding: '13px 16px', border: 0, borderRadius: 10, background: '#0D1411', color: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer', opacity: busy || !token.trim() ? 0.6 : 1 }}
      >
        {busy ? T('بنتأكد من المفتاح…') : T('دخول بالمفتاح')}
      </button>
      <p style={{ textAlign: 'center', marginTop: 12 }}>
        <button type="button" onClick={() => { setOpen(false); setErr('') }} style={{ background: 'none', border: 0, padding: 0, color: 'var(--theme-elevation-600, #5B6461)', textDecoration: 'underline', cursor: 'pointer', fontSize: 13 }}
          >{T('رجوع للدخول باسم المستخدم')}</button>
      </p>
    </form>
  )
}
