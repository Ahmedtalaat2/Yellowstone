'use client'
import { useEffect, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { tp2 } from '@/lib/i18n-platform'
import { SlotPicker, fmtWhen } from './BookingForm'

type B = { id: number; name: string; startsAt: string; mode: string; status: string; project: { title: string } | null; property: { title: string } | null }

/** The client's own link (from the confirmation e-mail): see, move or cancel the booking. */
export function ManageBooking({ token }: { token: string }) {
  const lang = useLang()
  const x = tp2(lang).book
  const [b, setB] = useState<B | null | undefined>(undefined)
  const [mode, setMode] = useState<'' | 'move' | 'cancel'>('')
  const [slot, setSlot] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => {
    fetch(`/api/consultations/manage?t=${encodeURIComponent(token)}`, { cache: 'no-store' }).then(async (r) => setB(r.ok ? (await r.json()).booking : null)).catch(() => setB(null))
  }, [token])
  const act = async (data: Record<string, unknown>, ok: string) => {
    setBusy(true); setMsg('')
    const r = await fetch('/api/consultations/manage', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ t: token, ...data }) })
    const j = await r.json().catch(() => ({}))
    setBusy(false)
    if (r.ok) { setB(j.booking); setMode(''); setMsg(ok) } else setMsg(j.error === 'slot' ? x.slotTaken : tp2(lang).chat.error)
  }
  if (b === undefined) return <p className="muted">…</p>
  if (!b) return <div className="empty">{x.notFound}</div>
  return (
    <div className="bk-manage">
      <dl className="bk-sum">
        <div><dt>{x.name}</dt><dd>{b.name}</dd></div>
        <div><dt>{x.time}</dt><dd>{fmtWhen(b.startsAt, lang)}</dd></div>
        <div><dt>{x.mode}</dt><dd>{x.modes[b.mode] || b.mode}</dd></div>
        {(b.project || b.property) && <div><dt>📍</dt><dd>{b.property?.title || b.project?.title}</dd></div>}
        <div><dt>✓</dt><dd><b>{x.status[b.status] || b.status}</b></dd></div>
      </dl>
      {msg && <p className="pf-saved" role="status">{msg}</p>}
      {b.status === 'upcoming' && (
        <>
          {mode === 'move' ? (
            <div className="bk-form">
              <SlotPicker value={slot} onChange={setSlot} />
              <button type="button" className="btn btn-dark btn-block" disabled={!slot || busy} onClick={() => act({ startsAt: slot }, x.moved)}>{x.move}</button>
            </div>
          ) : mode === 'cancel' ? (
            <div className="pf-sure"><button type="button" className="danger" disabled={busy} onClick={() => act({ cancel: true }, x.cancelled)}>{x.cancelSure}</button><button type="button" className="btn btn-outline" onClick={() => setMode('')}>×</button></div>
          ) : (
            <div className="bk-actions">
              <button type="button" className="btn btn-dark" onClick={() => setMode('move')}>{x.move}</button>
              <button type="button" className="pf-link-danger" onClick={() => setMode('cancel')}>{x.cancel}</button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
