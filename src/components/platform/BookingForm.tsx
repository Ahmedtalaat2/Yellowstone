'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { tp2 } from '@/lib/i18n-platform'
import { useMember } from './MemberProvider'

const TZ = 'Asia/Dubai'
const dayKey = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso))
export const fmtWhen = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-AE', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

/** Pick a day from the week table, then a free time. Used on /book, in the chat, and on the manage page (reschedule). */
export function SlotPicker({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const lang = useLang()
  const x = tp2(lang).book
  const [slots, setSlots] = useState<string[] | null>(null)
  const [day, setDay] = useState('')
  const times = useRef<HTMLDivElement>(null)
  useEffect(() => { if (day) times.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }) }, [day])
  useEffect(() => {
    fetch('/api/consultations/slots', { cache: 'no-store' }).then((r) => r.json()).then((j) => setSlots(j.slots || [])).catch(() => setSlots([]))
  }, [])
  const days = useMemo(() => new Set((slots || []).map(dayKey)), [slots])
  // week table, Monday to Saturday (Sunday is off): from the first free day's week to the last one's
  const cells = useMemo(() => {
    const all = [...days].sort()
    if (!all.length) return []
    const at = (k: string) => new Date(`${k}T12:00:00Z`)
    const first = at(all[0]), last = at(all[all.length - 1])
    first.setUTCDate(first.getUTCDate() - ((first.getUTCDay() + 6) % 7))
    last.setUTCDate(last.getUTCDate() + ((6 - last.getUTCDay() + 7) % 7))
    const out: string[] = []
    for (const d = first; d <= last; d.setUTCDate(d.getUTCDate() + 1)) if (d.getUTCDay() !== 0) out.push(d.toISOString().slice(0, 10))
    return out
  }, [days])
  const loc = lang === 'en' ? 'en-GB' : 'ar-AE'
  if (slots === null) return <div className="bk-load" aria-busy="true"><span className="sk" /><span className="sk" /></div>
  if (!slots.length) return <p className="muted">{x.none}</p>
  const fmt = (k: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(loc, { timeZone: TZ, ...o }).format(new Date(`${k}T08:00:00Z`))
  const time = (iso: string) => new Intl.DateTimeFormat(loc, { timeZone: TZ, hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
  return (
    <div className="bk-picker">
      <span className="bk-label">{x.day}</span>
      <div className="bk-week" role="radiogroup" aria-label={x.day}>
        {cells.slice(0, 6).map((k) => <span key={`h${k}`} className="bk-wd" aria-hidden="true">{fmt(k, { weekday: lang === 'en' ? 'short' : 'long' })}</span>)}
        {cells.map((k) => (
          <button key={k} type="button" role="radio" aria-checked={k === day} disabled={!days.has(k)} className={`bk-day${k === day ? ' on' : ''}`} aria-label={fmt(k, { weekday: 'long', day: 'numeric', month: 'long' })} onClick={() => { setDay(k); if (value && dayKey(value) !== k) onChange('') }}>
            <b>{fmt(k, { day: 'numeric' })}</b><small>{fmt(k, { month: 'short' })}</small>
          </button>
        ))}
      </div>
      {day && (
        <>
          <span className="bk-label">{x.time}</span>
          <div ref={times} className="bk-times" role="radiogroup" aria-label={x.time}>
            {slots.filter((s) => dayKey(s) === day).map((s) => <button key={s} type="button" role="radio" aria-checked={s === value} className={`chip${s === value ? ' on' : ''}`} onClick={() => onChange(s)}>{time(s)}</button>)}
          </div>
        </>
      )}
    </div>
  )
}

export function BookingForm({ project, property, chat, compact = false }: { project?: number; property?: number; chat?: { role: string; content: string }[]; compact?: boolean }) {
  const lang = useLang()
  const x = tp2(lang).book
  const { member } = useMember()
  const [f, setF] = useState({ name: '', phone: '', email: '', mode: property ? 'viewing' : 'call', topic: '' })
  const [slot, setSlot] = useState('')
  const [round, setRound] = useState(0) // loads the free times again after a clash
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState<{ when: string; manage: string } | null>(null)
  useEffect(() => { if (member) setF((v) => ({ ...v, name: v.name || member.name || '', email: v.email || member.email || '' })) }, [member])
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!slot) return setErr(x.pick)
    if (f.name.trim().length < 2 || f.phone.replace(/\D/g, '').length < 7 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim())) return setErr(x.fields)
    setBusy(true); setErr('')
    const r = await fetch('/api/consultations/book', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, startsAt: slot, project, property, chat, lang }) }).catch(() => null)
    setBusy(false)
    const j = r ? await r.json().catch(() => ({})) : {}
    if (r?.ok) return setDone({ when: fmtWhen(slot, lang), manage: j.manage })
    setErr(j.error === 'slot' ? x.slotTaken : j.error === 'fields' ? x.fields : tp2(lang).chat.error)
    if (j.error === 'slot') { setSlot(''); setRound((n) => n + 1) }
  }
  if (done) return <div className="bk-done" role="status"><p>{x.done(done.when)}</p>{done.manage && <a className="btn btn-outline" href={done.manage}>{x.manage}</a>}</div>
  return (
    <form className={`bk-form${compact ? ' compact' : ''}`} onSubmit={submit} noValidate>
      <SlotPicker key={round} value={slot} onChange={(s) => { setSlot(s); setErr('') }} />
      {(slot || !compact) && (
        <>
          <label className="pf-field"><span>{x.name}</span><input value={f.name} onChange={set('name')} autoComplete="name" required /></label>
          <label className="pf-field"><span>{x.phone}</span><input value={f.phone} onChange={set('phone')} inputMode="tel" autoComplete="tel" dir="ltr" required /></label>
          <label className="pf-field"><span>{x.email}</span><input value={f.email} onChange={set('email')} type="email" inputMode="email" autoComplete="email" dir="ltr" required /></label>
          <div className="bk-modes" role="radiogroup" aria-label={x.mode}>
            {Object.entries(x.modes).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={f.mode === k} className={`chip${f.mode === k ? ' on' : ''}`} onClick={() => setF({ ...f, mode: k })}>{l}</button>)}
          </div>
        </>
      )}
      {!compact && <label className="pf-field"><span>{x.topic}</span><textarea value={f.topic} onChange={set('topic')} rows={3} /></label>}
      {err && <p className="pf-err" role="alert">{err}</p>}
      {(slot || !compact) && <button className="btn btn-dark btn-block" type="submit" disabled={busy}>{busy ? '…' : x.submit}</button>}
    </form>
  )
}
