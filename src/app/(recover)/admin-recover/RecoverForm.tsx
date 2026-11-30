'use client'
import { useState } from 'react'

const box: React.CSSProperties = { maxWidth: 440, margin: '0 auto', padding: '72px 20px' }
const input: React.CSSProperties = { width: '100%', boxSizing: 'border-box', padding: '14px 16px', border: '1px solid #D9DCDB', borderRadius: 10, fontSize: 15, direction: 'ltr', outline: 'none' }
const btn: React.CSSProperties = { width: '100%', marginTop: 16, padding: '14px 16px', border: 0, borderRadius: 10, background: '#0D1411', color: '#fff', fontSize: 16, fontWeight: 600, cursor: 'pointer' }

export function RecoverForm() {
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  async function submit(e: React.FormEvent) {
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
      if (!r.ok) throw new Error(d.message || 'حصلت مشكلة، جرّب تاني.')
      setToken('')
      window.location.href = '/admin/account'
    } catch (e) {
      setErr((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <main style={box}>
      <div style={{ textAlign: 'center', marginBottom: 28 }}>
        <div style={{ fontFamily: 'Georgia, serif', fontSize: 40, lineHeight: 1 }}>Y</div>
        <div style={{ letterSpacing: 4, fontSize: 13, marginTop: 6 }}>YELLOWSTONE</div>
      </div>
      <h1 style={{ fontSize: 24, margin: '0 0 8px', textAlign: 'center' }}>نسيت كلمة السر؟</h1>
      <p style={{ color: '#5B6461', textAlign: 'center', margin: '0 0 28px', lineHeight: 1.7 }}>
        للمدير بس. حط مفتاح جيت هاب بتاع الموقع، وهتدخل اللوحة على طول. بعدها غيّر كلمة السر من صفحة حسابك.
      </p>
      <form onSubmit={submit}>
        <label htmlFor="tok" style={{ display: 'block', fontWeight: 600, marginBottom: 8 }}>مفتاح جيت هاب</label>
        <input id="tok" type="password" autoComplete="off" placeholder="github_pat_…" value={token} onChange={(e) => setToken(e.target.value)} style={input} required />
        {err ? <p role="alert" style={{ color: '#B42318', margin: '12px 0 0' }}>{err}</p> : null}
        <button type="submit" disabled={busy || !token.trim()} style={{ ...btn, opacity: busy || !token.trim() ? 0.6 : 1 }}>
          {busy ? 'بنتأكد من المفتاح…' : 'دخول'}
        </button>
      </form>
      <p style={{ textAlign: 'center', marginTop: 24 }}>
        <a href="/admin/login" style={{ color: '#0D1411' }}>رجوع لتسجيل الدخول</a>
      </p>
    </main>
  )
}
