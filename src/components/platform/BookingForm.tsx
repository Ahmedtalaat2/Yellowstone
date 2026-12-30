'use client'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { tp2 } from '@/lib/i18n-platform'
import { bookUi, uiDir, uiLang, uiLocale } from '@/lib/i18n-chat'
import { latinDigits } from '@/lib/contact'
import { useMember } from './MemberProvider'

const TZ = 'Asia/Dubai'
const dayKey = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(iso))
export const fmtWhen = (iso: string, lang: string) =>
  new Intl.DateTimeFormat(uiLocale(lang), { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
const fmtDay = (key: string, lang: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(uiLocale(lang), { timeZone: TZ, ...o }).format(new Date(`${key}T08:00:00Z`))
const LONG = { weekday: 'long', day: 'numeric', month: 'long' } as const

function useSlots(round = 0) {
  const [slots, setSlots] = useState<string[] | null>(null)
  useEffect(() => {
    let on = true
    fetch('/api/consultations/slots', { cache: 'no-store' }).then((r) => r.json()).then((j) => on && setSlots(j.slots || [])).catch(() => on && setSlots([]))
    return () => { on = false }
  }, [round])
  return slots
}

/** Small week table, Monday to Saturday (Sunday is off). Only days with free times can be picked. */
function DayGrid({ slots, day, onPick, lang, label }: { slots: string[]; day: string; onPick: (k: string) => void; lang: string; label: string }) {
  const days = useMemo(() => new Set(slots.map(dayKey)), [slots])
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
  return (
    <div className="bk-week" role="radiogroup" aria-label={label}>
      {cells.slice(0, 6).map((k) => <span key={`h${k}`} className="bk-wd" aria-hidden="true">{fmtDay(k, lang, { weekday: lang === 'ar' || lang === 'fa' || lang === 'ur' ? 'long' : 'short' })}</span>)}
      {cells.map((k) => (
        <button key={k} type="button" role="radio" aria-checked={k === day} disabled={!days.has(k)} className={`bk-day${k === day ? ' on' : ''}`} aria-label={fmtDay(k, lang, LONG)} onClick={() => onPick(k)}>
          <b>{Number(k.slice(8))}</b><small>{fmtDay(k, lang, { month: 'short' })}</small>
        </button>
      ))}
    </div>
  )
}

function TimeGrid({ slots, day, value, onPick, lang, label }: { slots: string[]; day: string; value: string; onPick: (iso: string) => void; lang: string; label: string }) {
  const time = new Intl.DateTimeFormat(uiLocale(lang), { timeZone: TZ, hour: 'numeric', minute: '2-digit' })
  return (
    <div className="bk-times" role="radiogroup" aria-label={label}>
      {slots.filter((s) => dayKey(s) === day).map((s) => <button key={s} type="button" role="radio" aria-checked={s === value} className={`chip${s === value ? ' on' : ''}`} onClick={() => onPick(s)}>{time.format(new Date(s))}</button>)}
    </div>
  )
}

const Loading = () => <div className="bk-load" aria-busy="true"><span className="sk" /><span className="sk" /></div>

/** Day and time together, for moving a booking on the client's own page. */
export function SlotPicker({ value, onChange }: { value: string; onChange: (iso: string) => void }) {
  const lang = useLang()
  const x = tp2(lang).book
  const slots = useSlots()
  const [day, setDay] = useState('')
  if (slots === null) return <Loading />
  if (!slots.length) return <p className="muted">{x.none}</p>
  return (
    <div className="bk-picker">
      <span className="bk-label">{x.day}</span>
      <DayGrid slots={slots} day={day} lang={lang} label={x.day} onPick={(k) => { setDay(k); if (value && dayKey(value) !== k) onChange('') }} />
      {day && <><span className="bk-label">{x.time}</span><TimeGrid slots={slots} day={day} value={value} lang={lang} label={x.time} onPick={onChange} /></>}
    </div>
  )
}

const STEPS = ['day', 'time', 'details', 'review'] as const

/** Books in four small steps, one at a time: day → time → details → check and confirm. Used in the chat and on /book. */
export function BookingForm({ project, property, chat, compact = false, language, again = false }: { project?: number; property?: number; chat?: { role: string; content: string }[]; compact?: boolean; language?: string; again?: boolean }) {
  const site = useLang()
  const lang = language ? uiLang(language) : site
  const x = bookUi(lang)
  const p = tp2(site).book
  const { member } = useMember()
  const [f, setF] = useState({ name: '', phone: '', email: '', mode: property ? 'viewing' : 'call', topic: '' })
  const [step, setStep] = useState(0)
  const [day, setDay] = useState('')
  const [slot, setSlot] = useState('')
  const [round, setRound] = useState(0) // loads the free times again after a clash
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState<{ when: string; manage: string } | null>(null)
  const [had, setHad] = useState<string[]>([]) // consultations already booked under this phone or e-mail
  const [sure, setSure] = useState(again) // the client knows and wants another one
  const [kept, setKept] = useState(false)
  const slots = useSlots(round)
  const box = useRef<HTMLFormElement>(null)
  const moved = useRef(false)
  useEffect(() => { if (member) setF((v) => ({ ...v, name: v.name || member.name || '', email: v.email || member.email || '' })) }, [member])
  // each step takes the place of the one before: keep it in view and move the keyboard to it
  useEffect(() => {
    if (!moved.current) return
    box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    if (step === 2) box.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true })
    else box.current?.querySelector<HTMLElement>('.bk-title')?.focus({ preventScroll: true })
  }, [step])
  const go = (n: number) => { moved.current = true; setErr(''); setStep(n) }
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => { setF({ ...f, [k]: k === 'phone' ? latinDigits(e.target.value) : e.target.value }); setErr('') }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (step === 2) {
      if (f.name.trim().length < 2 || f.phone.replace(/\D/g, '').length < 7 || !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim())) return setErr(x.fields)
      if (sure || busy) return go(3)
      setBusy(true)
      const c = await fetch('/api/consultations/check', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ phone: f.phone, email: f.email }) }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      setBusy(false)
      if (c?.existing?.length) return setHad(c.existing)
      return go(3)
    }
    if (step !== 3 || busy) return
    setBusy(true); setErr('')
    const r = await fetch('/api/consultations/book', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...f, startsAt: slot, project, property, chat, again: sure, lang: lang === 'ar' ? 'ar' : 'en' }) }).catch(() => null)
    const j = r ? await r.json().catch(() => ({})) : {}
    setBusy(false)
    if (r?.ok) return setDone({ when: fmtWhen(slot, lang), manage: j.manage })
    if (j.error === 'exists') return setHad(j.existing || [])
    if (j.error === 'slot') { setSlot(''); setRound((n) => n + 1); go(1); return setErr(x.taken) }
    setErr(j.error === 'fields' ? x.fields : x.error)
  }

  if (done) return (
    <div className="bk-done" role="status" dir={uiDir(lang)}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5" /><path d="m7.8 12.4 2.8 2.8 5.6-6" /></svg>
      <p>{done.when}<small>{x.done}</small></p>
      {done.manage && <a className="btn btn-outline" href={done.manage}>{x.manage}</a>}
    </div>
  )
  if (had.length && !sure) return (
    <div className="bk-had" role="status" dir={uiDir(lang)} lang={lang}>
      <p>{x.have}{had.map((h) => <b key={h}>{fmtWhen(h, lang)}</b>)}</p>
      {!kept && (
        <div className="bk-had-acts">
          <button type="button" className="btn btn-dark" onClick={() => setKept(true)}>{x.keep}</button>
          <button type="button" className="btn btn-outline" onClick={() => { setSure(true); go(3) }}>{x.another}</button>
        </div>
      )}
    </div>
  )
  if (slots === null) return <Loading />
  if (!slots.length) return <p className="muted" dir={uiDir(lang)}>{x.none}</p>
  const chosen = step === 0 ? '' : slot && step > 1 ? fmtWhen(slot, lang) : fmtDay(day, lang, LONG)
  const rows: [string, string, number][] = [[x.time, slot && fmtWhen(slot, lang), 0], [x.name, f.name, 2], [x.phone, f.phone, 2], [x.email, f.email, 2]]
  return (
    <form ref={box} className={`bk-form bk-steps${compact ? ' compact' : ''}`} dir={uiDir(lang)} lang={lang} onSubmit={submit} noValidate>
      <div className="bk-top">
        {step > 0 && (
          <button type="button" className="bk-back" onClick={() => go(step - 1)} aria-label={x.back}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5.5 8.5 12l6.5 6.5" /></svg>
          </button>
        )}
        <div className="bk-title" tabIndex={-1}><b>{x[STEPS[step]]}</b>{chosen && step < 3 && <small>{chosen}</small>}</div>
        <span className="bk-dots" role="img" aria-label={`${step + 1} / 4`}>{STEPS.map((s, i) => <i key={s} className={i <= step ? 'on' : ''} />)}</span>
      </div>
      <div key={step} className="bk-pane">
        {step === 0 && <DayGrid slots={slots} day={day} lang={lang} label={x.day} onPick={(k) => { if (slot && dayKey(slot) !== k) setSlot(''); setDay(k); go(1) }} />}
        {step === 1 && <TimeGrid slots={slots} day={day} value={slot} lang={lang} label={x.time} onPick={(s) => { setSlot(s); go(2) }} />}
        {step === 2 && (
          <>
            <label className="pf-field"><span>{x.name}</span><input value={f.name} onChange={set('name')} autoComplete="name" required /></label>
            <label className="pf-field"><span>{x.phone}</span><input value={f.phone} onChange={set('phone')} type="tel" inputMode="tel" autoComplete="tel" dir="ltr" required /></label>
            <label className="pf-field"><span>{x.email}</span><input value={f.email} onChange={set('email')} type="email" inputMode="email" autoComplete="email" dir="ltr" required /></label>
            {!compact && (
              <>
                <div className="bk-modes" role="radiogroup" aria-label={p.mode}>
                  {Object.entries(p.modes).map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={f.mode === k} className={`chip${f.mode === k ? ' on' : ''}`} onClick={() => setF({ ...f, mode: k })}>{l}</button>)}
                </div>
                <label className="pf-field"><span>{p.topic}</span><textarea value={f.topic} onChange={set('topic')} rows={3} /></label>
              </>
            )}
          </>
        )}
        {step === 3 && (
          <ul className="bk-check">
            {rows.map(([l, v, to]) => (
              <li key={l}>
                {l !== x.time && <span>{l}</span>}<b><bdi>{v}</bdi></b>
                <button type="button" onClick={() => go(to)} aria-label={`${x.edit}: ${l}`}>{x.edit}</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {err && <p className="pf-err" role="alert">{err}</p>}
      {step > 1 && <button className="btn btn-dark btn-block" type="submit" disabled={busy}>{busy ? '…' : step === 2 ? x.next : x.confirm}</button>}
    </form>
  )
}
