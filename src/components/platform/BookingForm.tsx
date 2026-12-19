'use client'
import { useEffect, useMemo, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { tp2 } from '@/lib/i18n-platform'
import { useMember } from './MemberProvider'

const TZ = 'Asia/Dubai'
const dayKey = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso))
export const fmtWhen = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-AE', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

/** Pick a free slot (Dubai office hours) and book. Used on /book, in the chat, and on the manage page (reschedule). */
export function SlotPicker({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const lang = useLang()
  const x = tp2(lang).book
  const [slots, setSlots] = useState<string[] | null>(null)
  const [day, setDay] = useState('')
  useEffect(() => {
    fetch('/api/consultations/slots', { cache: 'no-store' }).then((r) => r.json()).then((j) => setSlots(j.slots || [])).catch(() => setSlots([]))
  }, [])
  const days = useMemo(() => [...new Set((slots || []).map(dayKey))], [slots])
  useEffect(() => { if (!day && days[0]) setDay(days[0]) }, [days, day])
  if (slots === null) return <p className="muted">…</p>
  if (!slots.length) return <p className="muted">{x.none}</p>
  const dayLabel = (k: string) => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-AE', { timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(`${k}T08:00:00Z`))
  const time = (iso: string) => new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-AE', { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
  return (
    <div className="bk-picker">
      <span className="bk-label">{x.day}</span>
      <div className="bk-days" role="radiogroup" aria-label={x.day}>
        {days.map((d) => <button key={d} type="button" role="radio" aria-checked={d === day} className={`chip${d === day ? ' on' : ''}`} onClick={() => setDay(d)}>{dayLabel(d)}</button>)}
      </div>
      <span className="bk-label">{x.time}</span>
      <div className="bk-times" role="radiogroup" aria-label={x.time}>
        {slots.filter((s) => dayKey(s) === day).map((s) => <button key={s} type="button" role="radio" aria-checked={s === value} className={`chip${s === value ? ' on' : ''}`} onClick={() => onChange(s)}>{time(s)}</button>)}
      </div>
    </div>
  )
}

export function BookingForm({ project, property, chatSummary, compact = false }: { project?: number; property?: number; chatSummary?: string; compact?: boolean }) {
  const lang = useLang()
  const x = tp2(lang).book
  const { member } = useMember()
  const [f, setF] = useState({ name: '', phone: '', email: '', mode: property ? 'viewing' : 'call', topic: '' })
  const [slot, setSlot] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState<{ when: string; manage: string } | null>(null)
  useEffect(() => { if (member) setF((v) => ({ ...v, name: v.name || member.name || '', email: v.email || member.email || '' })) }, [member])
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (f.name.trim().length < 2 || f.phone.replace(/\D/g, '').length < 7) return setErr(x.fields)
    if (!slot) return setErr(x.time)
    setBusy(true); setErr('')
    const r = await fetch('/api/consultations/book', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, startsAt: slot, project, property, chatSummary, lang }) }).catch(() => null)
    setBusy(false)
    const j = r ? await r.json().catch(() => ({})) : {}
    if (r?.ok) return setDone({ when: fmtWhen(slot, lang), manage: j.manage })
    setErr(j.error === 'slot' ? x.slotTaken : j.error === 'fields' ? x.fields : tp2(lang).chat.error)
    if (j.error === 'slot') setSlot('')
  }
  if (done) return <div className="bk-done" role="status"><p>{x.done(done.when)}</p>{done.manage && <a className="btn btn-outline" href={done.manage}>{x.manage}</a>}</div>
  return (
    <form className={`bk-form${compact ? ' compact' : ''}`} onSubmit={submit} noValidate>
      <label className="pf-field"><span>{x.name}</span><input value={f.name} onChange={set('name')} autoComplete="name" required /></label>
      <label className="pf-field"><span>{x.phone}</span><input value={f.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" dir="ltr" required /></label>
      {!compact && <label className="pf-field"><span>{x.email}</span><input value={f.email} onChange={set('email')} type="email" inputMode="email" autoComplete="email" dir="ltr" /></label>}
      <div className="bk-modes" role="radiogroup" aria-label={x.mode}>
        {Object.entries(x.modes).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={f.mode === k} className={`chip${f.mode === k ? ' on' : ''}`} onClick={() => setF({ ...f, mode: k })}>{l}</button>)}
      </div>
      <SlotPicker value={slot} onChange={(s) => { setSlot(s); setErr('') }} />
      {!compact && <label className="pf-field"><span>{x.topic}</span><textarea value={f.topic} onChange={set('topic')} rows={3} /></label>}
      {err && <p className="pf-err" role="alert">{err}</p>}
      <button className="btn btn-dark btn-block" type="submit" disabled={busy}>{busy ? '…' : x.submit}</button>
    </form>
  )
}
