'use client'
import { useEffect, useRef, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { usePublicPath } from '../site/usePublicPath'
import { tp2 } from '@/lib/i18n-platform'
import { lp } from '@/lib/i18n'
import { formatPrice } from '@/lib/fmt'
import { BookingForm } from './BookingForm'

type Card = { id: number; kind: 'project' | 'property'; title: string; slug: string; img: string; price: number | null; purpose?: string }
type Msg = { role: 'user' | 'assistant'; content: string; cards?: Card[]; followups?: string[]; action?: string }
const KEY = 'jx-chat'

/** Which kind of page the client is on, for page-aware starter questions and context. */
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
 * offers follow-up questions, and always has "talk to a consultant". Booking happens inside the chat.
 */
export function ChatWidget() {
  const lang = useLang()
  const x = tp2(lang).chat
  const path = usePublicPath()
  const kind = pageKind(path)
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [booking, setBooking] = useState(false)
  const [summary, setSummary] = useState('')
  const list = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLTextAreaElement>(null)
  const fab = useRef<HTMLButtonElement>(null)

  // keep the conversation while the client moves between pages (this tab only)
  useEffect(() => { try { const s = JSON.parse(sessionStorage.getItem(KEY) || 'null'); if (s?.msgs) { setMsgs(s.msgs); setSummary(s.summary || '') } } catch {} }, [])
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify({ msgs: msgs.slice(-30), summary })) } catch {} }, [msgs, summary])
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight, behavior: 'smooth' }) }, [msgs, busy, booking])
  useEffect(() => { if (open) setTimeout(() => input.current?.focus(), 50) }, [open])
  useEffect(() => {
    if (!open) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setOpen(false); fab.current?.focus() } }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [open])

  const send = async (q: string) => {
    const content = q.trim()
    if (!content || busy) return
    const next: Msg[] = [...msgs, { role: 'user', content }]
    setMsgs(next); setText(''); setBusy(true); setBooking(false)
    try {
      const r = await fetch('/api/consultations/chat', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang, page: `${kind}: ${document.title}`, messages: next.map(({ role, content }) => ({ role, content })) }),
      })
      if (!r.ok || !r.body) throw new Error()
      // the answer arrives piece by piece (one JSON per line), so the client reads it while it is written
      const reader = r.body.getReader()
      const dec = new TextDecoder()
      let buf = ''
      let shown = ''
      let j: { answer: string; cards?: Card[]; followups?: string[]; action?: string; summary?: string } | null = null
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
            setMsgs([...next, { role: 'assistant', content: shown }])
          } else if (ev.done) j = ev.done
        }
      }
      if (!j) throw new Error()
      setMsgs([...next, { role: 'assistant', content: j.answer, cards: j.cards, followups: j.followups, action: j.action }])
      if (j.summary) setSummary(j.summary)
      if (j.action === 'book') setBooking(true)
    } catch {
      setMsgs([...next, { role: 'assistant', content: x.error }])
    } finally { setBusy(false) }
  }

  const transcript = () => [summary, ...msgs.slice(-8).map((m) => `${m.role === 'user' ? '👤' : '🤖'} ${m.content}`)].filter(Boolean).join('\n').slice(0, 3800)
  const last = msgs[msgs.length - 1]
  const starters = x.starters[kind] || x.starters.home

  return (
    <>
      <button ref={fab} type="button" className={`cw-fab${open ? ' on' : ''}`} aria-expanded={open} aria-controls="cw-panel" onClick={() => setOpen(!open)} aria-label={x.open}>
        {open ? <span aria-hidden="true">×</span> : <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M12 3C6.5 3 2 6.9 2 11.7c0 2.4 1.1 4.6 3 6.2L4.3 21l3.6-1.7c1.3.4 2.7.7 4.1.7 5.5 0 10-3.9 10-8.7S17.5 3 12 3Zm-4 9.5a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Zm4 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Zm4 0a1.3 1.3 0 1 1 0-2.6 1.3 1.3 0 0 1 0 2.6Z" /></svg>}
      </button>
      {open && (
        <section id="cw-panel" className="cw" role="dialog" aria-label={x.title}>
          <header className="cw-head">
            <div><b>{x.title}</b><small>{x.sub}</small></div>
            <button type="button" className="cw-x" onClick={() => { setOpen(false); fab.current?.focus() }} aria-label={x.close}>×</button>
          </header>
          <div className="cw-list" ref={list} aria-live="polite">
            <div className="cw-msg bot">{x.hello}</div>
            {msgs.map((m, i) => (
              <div key={i} className={`cw-msg ${m.role === 'user' ? 'me' : 'bot'}`}>
                <p>{m.content}</p>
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
              </div>
            ))}
            {busy && msgs[msgs.length - 1]?.role !== 'assistant' && <div className="cw-msg bot cw-typing" aria-label={x.thinking}><span /><span /><span /></div>}
            {booking && <div className="cw-book"><BookingForm compact chatSummary={transcript()} /></div>}
          </div>
          <div className="cw-suggest">
            {(!msgs.length ? starters : last?.role === 'assistant' ? last.followups || [] : []).map((s) => <button key={s} type="button" className="chip" onClick={() => send(s)}>{s}</button>)}
            {!booking && msgs.length > 0 && <button type="button" className="chip cw-human" onClick={() => setBooking(true)}>{x.human}</button>}
          </div>
          <form className="cw-input" onSubmit={(e) => { e.preventDefault(); send(text) }}>
            <textarea ref={input} rows={1} value={text} maxLength={1000} placeholder={x.placeholder} aria-label={x.placeholder}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(text) } }} />
            <button type="submit" className="cw-send" disabled={busy || !text.trim()} aria-label={x.send}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M3 20.5 21 12 3 3.5l.01 6.6L15 12 3.01 13.9 3 20.5Z" /></svg>
            </button>
          </form>
          <p className="cw-note">{x.note}</p>
        </section>
      )}
    </>
  )
}
