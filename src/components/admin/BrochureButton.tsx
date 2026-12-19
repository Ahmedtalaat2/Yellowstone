'use client'
import React, { useRef, useState } from 'react'
import { useT } from './useT'

/** "إضافة من بروشور": upload the developer's PDF → AI makes a draft project → open it for review. */
export function BrochureButton() {
  const { T } = useT()
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const pick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setBusy(true); setErr('')
    const fd = new FormData()
    fd.append('file', file)
    const r = await fetch('/api/projects/from-brochure', { method: 'POST', body: fd, credentials: 'include' }).catch(() => null)
    const j = r ? await r.json().catch(() => ({})) : {}
    setBusy(false)
    if (r?.ok && j.id) window.location.href = `/admin/collections/projects/${j.id}`
    else setErr(j.error || T('حصلت مشكلة، جرّب تاني.'))
  }
  return (
    <span className="ys-broch">
      <button type="button" className="ys-plist-add ghost" disabled={busy} onClick={() => input.current?.click()}>
        {busy ? T('بيقرا البروشور… (دقيقة تقريباً)') : T('✨ إضافة من بروشور PDF')}
      </button>
      <input ref={input} type="file" accept="application/pdf" hidden onChange={pick} />
      {err && <span className="ys-broch-err" role="alert">{err}</span>}
    </span>
  )
}
