'use client'
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { usePublicPath } from '../site/usePublicPath'
import { tp2 } from '@/lib/i18n-platform'
import { lp } from '@/lib/i18n'
import { formatPrice, waLink } from '@/lib/fmt'
import { BookingForm, fmtWhen } from './BookingForm'
import { bookUi, uiDir, uiLang } from '@/lib/i18n-chat'
import { useVoice } from './useVoice'
import { contactIn } from '@/lib/contact'
import { useMember } from './MemberProvider'

type Card = { id: number; kind: 'project' | 'property'; title: string; slug: string; img: string; price: number | null; purpose?: string }
type Mine = { startsAt: string; manage?: string } // the client's own booking
type Msg = { bookings?: Mine[]; role: 'user' | 'assistant'; content: string; cards?: Card[]; action?: string; lang?: string; say?: string; speech?: string; at?: number }
const KEY = 'jx-chat-2'
const KEEP = 180 * 864e5 // a guest's chat stays this long in their browser
const AWAY = 6 * 3600e3 // after this long, opening the chat again brings a welcome with suggestions

/** Which kind of page the client is on, sent as context. */
function pageKind(path: string) {
  const p = path.replace(/^\/en(?=\/|$)/, '') || '/'
  if (p.startsWith('/projects/')) return 'project'
  if (p.startsWith('/properties/')) return 'property'
  if (p.startsWith('/areas/')) return 'area'
  if (p.startsWith('/developers/')) return 'developer'
  if (p.startsWith('/market')) return 'market'
  return 'home'
}

/**
 * The smart advisor. Answers only from the dashboard data (server side), shows projects/units as cards,
 * and books a consultation inside the chat: days, then free times, then the client's details.
 */
const Spark = ({ size }: { size: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M20.5 11.2a8.3 8.3 0 0 1-8.4 8.1 8.8 8.8 0 0 1-3.6-.8L4 20l1.3-3.9a7.8 7.8 0 0 1-1.6-4.9 8.3 8.3 0 0 1 8.4-8.1c.8 0 1.6.1 2.3.3" />
    <path d="M12 7.8c.4 2 1.3 2.9 3.3 3.3-2 .4-2.9 1.3-3.3 3.3-.4-2-1.3-2.9-3.3-3.3 2-.4 2.9-1.3 3.3-3.3Z" fill="currentColor" stroke="none" />
    <path d="M18.9 2.5c.3 1.5 1 2.2 2.5 2.5-1.5.3-2.2 1-2.5 2.5-.3-1.5-1-2.2-2.5-2.5 1.5-.3 2.2-1 2.5-2.5Z" fill="currentColor" stroke="none" />
  </svg>
)
const Close = ({ size }: { size: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" /></svg>
)

const Mic = ({ size }: { size: number }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></svg>
)
const Bin = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.8h5V7M6.5 7l.8 12.2h9.4L17.5 7M10.2 10.8v5M13.8 10.8v5" /></svg>
const Up = () => <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 19V5.5M5.8 11.5 12 5.3l6.2 6.2" /></svg>

export function ChatWidget({ whatsapp }: { whatsapp?: string | null }) {
  const lang = useLang()
  const x = tp2(lang).chat
  const path = usePublicPath()
  const kind = pageKind(path)
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [booking, setBooking] = useState(false)
  const [hearing, setHearing] = useState(false) // turning the recording into text
  const [note, setNote] = useState('')
  const voice = useVoice()
  const { member, login } = useMember()
  const client = member?.name?.trim() || '' // signed-in client; everyone else sees the company
  const shutRef = useRef(() => {})
  const panel = useRef<HTMLElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const fab = useRef<HTMLButtonElement>(null)

  // the conversation stays in this browser; a signed-in client also has it in their account, on any device
  const [memory, setMemory] = useState('') // a guest's note, sent back with each message (a member's is on the server)
  const [syncing, setSyncing] = useState(false)
  const [erase, setErase] = useState(false)
  const owner = useRef(0) // whose chat is in this browser: a member id, or 0 for a guest
  const synced = useRef<number | null>(null)
  const round = useRef(0) // goes up when the chat is erased or changes hands, so a late answer is not added to it
  useEffect(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null')
      if (!s?.msgs?.length || Date.now() - (s.at || 0) > KEEP) return
      owner.current = s.owner || 0
      setMsgs(s.msgs)
      setMemory(s.memory || '')
    } catch {}
  }, [])
  useEffect(() => { try { if (msgs.length) localStorage.setItem(KEY, JSON.stringify({ owner: owner.current, msgs: msgs.slice(-60), memory, at: msgs[msgs.length - 1].at || Date.now() })) } catch {} }, [msgs, memory])
  const wipe = () => {
    round.current++
    owner.current = member?.id || 0
    setMsgs([]); setMemory(''); setBooking(false); setBusy(false); setNote('')
    try { localStorage.removeItem(KEY) } catch {}
  }
  const eraseAll = async () => {
    if (member) {
      const r = await fetch('/api/members/chat', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: '{"clear":true}' }).catch(() => null)
      if (!r?.ok) { setErase(false); return setNote(x.error) }
    }
    wipe(); setErase(false)
  }
  useEffect(() => {
    if (member === undefined) return
    const id = member?.id || 0
    if (!id && owner.current) { wipe(); synced.current = null } // signed out: nothing stays for the next person on this device
    if (!open || synced.current === id) return
    synced.current = id
    const sync = async () => {
      const same = owner.current === id
      let list = same || !owner.current ? msgs : []
      let known = same || !owner.current ? memory : ''
      if (id) {
        round.current++
        setSyncing(true)
        const guest = !owner.current && list.length ? { add: list.map((m) => ({ role: m.role, content: m.content, at: m.at, lang: m.lang, p: m.cards?.filter((c) => c.kind === 'project').map((c) => c.id), u: m.cards?.filter((c) => c.kind === 'property').map((c) => c.id) })), memory: known } : {}
        const r = await fetch('/api/members/chat', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lang, ...guest }), signal: AbortSignal.timeout(8000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
        setSyncing(false)
        if (r) {
          // this browser already shows the same chat, with its buttons and voice: leave it
          if (!(same && list.length && r.log.at(-1)?.content === list.at(-1)?.content)) list = r.log
          known = r.memory
          owner.current = id
        } else synced.current = null
        if (r || !same) { setMsgs(list); setMemory(known) }
        if (!r) return
      }
      const last = list.at(-1)?.at
      if (known && last && Date.now() - last > AWAY) run(list, { back: Math.floor((Date.now() - last) / 864e5) })
    }
    sync()
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per open chat and client, with the chat as it is then
  }, [open, member])
  /** Down to the newest message; an answer taller than the screen is shown from its first line. */
  const toLatest = (behavior: ScrollBehavior) => {
    const el = list.current
    if (!el) return
    const last = el.lastElementChild
    const start = last?.classList.contains('bot') ? el.scrollTop + last.getBoundingClientRect().top - el.getBoundingClientRect().top - 10 : Infinity
    el.scrollTo({ top: Math.min(start, el.scrollHeight - el.clientHeight), behavior })
  }
  useEffect(() => { toLatest('smooth') }, [msgs, busy, syncing, erase, booking, hearing, note, open])
  // the days load a moment after the booking card opens: bring the whole card into view then
  useEffect(() => {
    const card = booking && list.current?.querySelector('.cw-book')
    if (!card) return
    const ro = new ResizeObserver(() => { if (card.clientHeight > 180) { toLatest('smooth'); ro.disconnect() } })
    ro.observe(card)
    return () => ro.disconnect()
  }, [booking])
  // on a phone the keyboard waits until the client taps the box, so the messages are seen first
  useEffect(() => { if (open && !matchMedia('(pointer: coarse)').matches) setTimeout(() => input.current?.focus(), 50) }, [open])
  // phones: the keyboard covers the page without resizing it, so the card follows the part that is really visible
  useEffect(() => {
    const vv = window.visualViewport
    if (!open || !vv) return
    let last = 0
    const fit = () => {
      const el = panel.current
      if (!el || vv.scale > 1.01) return
      el.style.setProperty('--vv-h', `${Math.round(vv.height)}px`)
      el.style.setProperty('--vv-t', `${Math.round(vv.offsetTop)}px`)
      el.toggleAttribute('data-typing', vv.height < window.screen.height * 0.66)
      if (Math.round(vv.height) === last) return
      last = Math.round(vv.height)
      const field = document.activeElement
      if (field && field !== input.current && list.current?.contains(field)) field.scrollIntoView({ block: 'center' })
      else toLatest('auto')
    }
    fit()
    vv.addEventListener('resize', fit)
    vv.addEventListener('scroll', fit)
    return () => { vv.removeEventListener('resize', fit); vv.removeEventListener('scroll', fit) }
  }, [open])
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') shutRef.current() }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const shut = () => { voice.stop(false); voice.quiet(); setOpen(false); fab.current?.focus() }
  useEffect(() => { shutRef.current = shut })
  const talk = async () => {
    setNote('')
    try {
      await voice.start(async (file, seconds) => {
        setHearing(true)
        const form = new FormData()
        form.set('audio', file, 'voice')
        form.set('seconds', String(Math.round(seconds)))
        const r = await fetch('/api/consultations/hear', { method: 'POST', body: form }).catch(() => null)
        const j = r?.ok ? await r.json().catch(() => null) : null
        setHearing(false)
        if (!j) return setNote(x.voice.off)
        if (!j.text) return setNote(x.voice.empty)
        send(j.text, true)
      })
    } catch { setNote(x.voice.denied) }
  }

  const send = (q: string, spoken = false) => {
    const content = q.trim()
    if (!content || busy || syncing) return
    setText(''); setBooking(false); setNote(''); setErase(false)
    if (!spoken) voice.quiet()
    run([...msgs, { role: 'user', content, at: Date.now() }], { spoken })
  }
  /** Gets the next answer for this chat. back = the client returned after that many days: a welcome with fresh suggestions. */
  const run = async (next: Msg[], { spoken = false, back }: { spoken?: boolean; back?: number } = {}) => {
    const mine = round.current
    const put = (m: Msg[]) => { if (mine === round.current) setMsgs(m) }
    put(next); setBusy(true)
    let answered = false
    try {
      const r = await fetch('/api/consultations/chat', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, voice: spoken, back, memory: member ? undefined : memory, page: `${kind}: ${document.title}`, messages: next.slice(-20).map(({ role, content }) => ({ role, content })) }),
      })
      if (!r.ok || !r.body) throw new Error()
      // the answer arrives piece by piece (one JSON per line), so the client reads it while it is written
      const reader = r.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      let shown = ''
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        buf += dec.decode(value, { stream: true })
        let nl: number
        while ((nl = buf.indexOf('\n')) >= 0) {
          const line = buf.slice(0, nl).trim()
          buf = buf.slice(nl + 1)
          if (!line) continue
          const ev = JSON.parse(line)
          if (ev.error) throw new Error()
          if (typeof ev.t === 'string') {
            shown += ev.t
            put([...next, { role: 'assistant', content: shown }])
          } else if (ev.done) {
            const j = ev.done as { answer: string; bookings?: Mine[]; cards?: Card[]; action?: string; lang?: string; say?: string; speech?: string }
            answered = true
            put([...next, { role: 'assistant', content: j.answer, cards: j.cards, bookings: j.bookings, action: j.action, lang: j.lang, say: j.say, speech: j.speech, at: Date.now() }])
            if (mine !== round.current) continue
            setBusy(false)
            if (j.say) voice.speak(j.speech || j.answer, j.say)
            if (j.action === 'book') { setBooking(true); if (matchMedia('(pointer: coarse)').matches) input.current?.blur() } // the keyboard makes room for the days
          } else if (typeof ev.memory === 'string' && mine === round.current) setMemory(ev.memory) // comes a moment after the answer
        }
      }
      if (!answered) throw new Error()
    } catch {
      if (!answered) put(back === undefined ? [...next, { role: 'assistant', content: x.error }] : next)
    } finally { if (!answered && mine === round.current) setBusy(false) }
  }
  const signIn = () => login({ title: x.loginTitle, sub: x.loginSub, email: [...msgs].reverse().map((m) => (m.role === 'user' ? contactIn(m.content)?.email : '')).find(Boolean) })

  const clock = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-AE', { hour: 'numeric', minute: '2-digit' })
  return (
    <>
      <button ref={fab} type="button" className={`cw-fab${open ? ' on' : ''}`} aria-expanded={open} aria-controls="cw-panel" onClick={() => (open ? shut() : setOpen(true))} aria-label={x.open}>
        {open ? <Close size={24} /> : <Spark size={29} />}
      </button>
      {open && <div className="cw-back" onClick={shut} aria-hidden="true" />}
      {open && (
        <section ref={panel} id="cw-panel" className="cw" role="dialog" aria-label={x.title}>
          <header className="cw-head">
            {client
              ? <span className="cw-ava cw-ini" aria-hidden="true">{[...client][0].toUpperCase()}</span>
              : <span className="cw-logo" aria-hidden="true"><b>JISRIX</b><i>REAL ESTATE</i></span>}
            <div className="cw-who"><b dir="auto">{client ? x.hi(client) : x.company}</b><small>{client ? x.title : x.sub}</small></div>
            {member === null && <button type="button" className="cw-in" onClick={signIn}>{x.login}</button>}
            {msgs.length > 0 && <button type="button" className="cw-x" onClick={() => setErase(!erase)} aria-label={x.clear} title={x.clear}><Bin /></button>}
            <button type="button" className="cw-x" onClick={shut} aria-label={x.close}><Close size={20} /></button>
          </header>
          <div className="cw-list" ref={list} aria-live="polite">
            <div className="cw-msg bot">{x.hello}</div>
            {msgs.map((m, i) => (
              <div key={i} className={`cw-msg ${m.role === 'user' ? 'me' : 'bot'}`}>
                <p dir="auto">{m.content}</p>
                {m.say && (
                  <button type="button" className={`cw-say${voice.playing === m.say ? ' on' : ''}`} onClick={() => (voice.playing === m.say ? voice.quiet() : voice.speak(m.speech || m.content, m.say!))} aria-label={voice.playing === m.say ? x.voice.pause : x.voice.play}>
                    {voice.playing === m.say
                      ? <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2.5" /></svg>
                      : <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M8 5.2v13.6a.8.8 0 0 0 1.2.7l10.6-6.8a.8.8 0 0 0 0-1.4L9.2 4.5a.8.8 0 0 0-1.2.7Z" /></svg>}
                    <span className="cw-wave" aria-hidden="true"><i /><i /><i /><i /><i /><i /><i /></span>
                  </button>
                )}
                {m.cards && m.cards.length > 0 && (
                  <div className="cw-cards">
                    {m.cards.map((c) => (
                      <a key={`${c.kind}${c.id}`} className="cw-card" href={lp(lang, `/${c.kind === 'project' ? 'projects' : 'properties'}/${c.slug}`)}>
                        {c.img ? <img src={c.img} alt="" loading="lazy" /> : <span className="ph" />}
                        <b>{c.title}</b>
                        {c.price ? <small dir="ltr">{formatPrice(c.price, lang)}</small> : null}
                      </a>
                    ))}
                  </div>
                )}
                {m.bookings?.map((b) => (
                  <div key={b.startsAt} className="cw-mine" dir={uiDir(uiLang(m.lang || lang))}>
                    <b>{fmtWhen(b.startsAt, uiLang(m.lang || lang))}</b>
                    {b.manage && <a href={b.manage}>{bookUi(m.lang || lang).manage}</a>}
                  </div>
                ))}
                {m.at && <time className="cw-at" dateTime={new Date(m.at).toISOString()}>{clock.format(m.at)}</time>}
                {m.action === 'login' && !member && <div className="cw-acts"><button type="button" className="cw-act" onClick={signIn}>{x.loginTitle}</button></div>}
                {m.action === 'handoff' && (
                  <div className="cw-acts">
                    <button type="button" className="cw-act" onClick={() => setBooking(true)}>{x.book}</button>
                    {whatsapp && <a className="cw-act wa" href={waLink(whatsapp)} target="_blank" rel="noopener">{x.wa}</a>}
                  </div>
                )}
              </div>
            ))}
            {(syncing || (busy && !(msgs.at(-1)?.role === 'assistant' && !msgs.at(-1)?.at))) && <div className="cw-msg bot cw-typing" aria-label={x.thinking}><span /><span /><span /></div>}
            {hearing && <div className="cw-msg me cw-soft">{x.voice.reading}</div>}
            {erase && <div className="cw-msg bot" role="alertdialog" aria-label={x.clearSure}><p>{x.clearSure}</p><div className="cw-acts"><button type="button" className="cw-act" onClick={eraseAll}>{x.clearYes}</button><button type="button" className="cw-act cw-plain" onClick={() => setErase(false)}>{x.clearNo}</button></div></div>}
            {note && <div className="cw-msg bot" role="status">{note}</div>}
            {booking && <div className="cw-book"><BookingForm compact again={msgs.some((m) => m.bookings?.length)} language={[...msgs].reverse().find((m) => m.lang)?.lang || lang} chat={msgs.map(({ role, content }) => ({ role, content }))} /></div>}
          </div>
          {voice.recording ? (
            <div className="cw-input cw-rec">
              <button type="button" className="cw-x" onClick={() => voice.stop(false)} aria-label={x.voice.cancel}><Close size={20} /></button>
              <div className="cw-live" role="status"><i /><b>{x.voice.listening}</b><time dir="ltr">{`0:${String(Math.min(voice.seconds, 59)).padStart(2, '0')}`}</time></div>
              <button type="button" className="cw-send" onClick={() => voice.stop(true)} aria-label={x.voice.stop} autoFocus><Up /></button>
            </div>
          ) : (
            <form className="cw-input" onSubmit={(e) => { e.preventDefault(); send(text) }}>
              <textarea ref={input} rows={1} value={text} maxLength={1000} dir={text ? 'auto' : undefined} placeholder={x.placeholder} aria-label={x.placeholder}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text) } }} />
              {voice.ready && !text.trim()
                ? <button type="button" className="cw-send cw-mic" disabled={busy || syncing || hearing} onClick={talk} aria-label={x.voice.start} title={x.voice.start}><Mic size={22} /></button>
                : <button type="submit" className="cw-send" onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} disabled={busy || syncing || !text.trim()} aria-label={x.send}><Up /></button>}
            </form>
          )}
        </section>
      )}
    </>
  )
}
