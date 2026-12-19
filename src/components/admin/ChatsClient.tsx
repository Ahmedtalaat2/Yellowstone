'use client'
import React, { useCallback, useEffect, useRef, useState } from 'react'
import { useT } from './useT'
import { dateLocale } from './dict'

type Thread = { id: number; own: boolean; name: string | null; role: string; company: string | null; last: { body: string; at: string; mine: boolean } | null; unread: number }
type File = { id: number; url: string; name: string; mime: string; thumb: string | null }
type Msg = { id: number; body: string; at: string; mine: boolean; fromName: string; files: File[]; request: { id: number; title: string; status: string } | null; seen: boolean }

const initials = (s: string) => s.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('')

/** WhatsApp-like: conversations on the side, one per person, unread badges, photos and files, polling. */
export function ChatsClient() {
  const { T, lang } = useT()
  const [threads, setThreads] = useState<Thread[] | null>(null)
  const [cur, setCur] = useState<number | null>(null)
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [head, setHead] = useState<{ name: string; company: string | null; side: string } | null>(null)
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [q, setQ] = useState('')
  const end = useRef<HTMLDivElement>(null)
  const lastId = useRef<number | null>(null)

  const loadThreads = useCallback(async () => {
    const r = await fetch('/api/messages/threads', { credentials: 'include' })
    const d = await r.json().catch(() => ({}))
    const list: Thread[] = d.threads || []
    setThreads(list)
    setCur((c) => {
      if (c != null) return c
      const want = Number(new URLSearchParams(window.location.search).get('u'))
      if (want && list.some((t) => t.id === want)) return want
      // a developer / employee has one conversation: open it straight away
      return list.length === 1 || (list[0]?.own && window.innerWidth > 900) ? list[0].id : null
    })
  }, [])

  const loadThread = useCallback(async (id: number) => {
    const r = await fetch(`/api/messages/thread/${id}`, { credentials: 'include' })
    if (!r.ok) return
    const d = await r.json()
    setMsgs(d.messages || [])
    setHead({ name: d.side === 'owner' ? '' : d.owner.name, company: d.side === 'owner' ? null : d.owner.company, side: d.side })
  }, [])

  useEffect(() => {
    loadThreads()
    const t = setInterval(loadThreads, 15000)
    return () => clearInterval(t)
  }, [loadThreads])

  useEffect(() => {
    if (cur == null) return
    setMsgs([])
    lastId.current = null
    loadThread(cur).then(loadThreads)
    const t = setInterval(() => loadThread(cur), 5000)
    return () => clearInterval(t)
  }, [cur, loadThread, loadThreads])

  useEffect(() => {
    const last = msgs[msgs.length - 1]?.id ?? null
    if (last !== lastId.current) end.current?.scrollIntoView({ block: 'end' })
    lastId.current = last
  }, [msgs])

  async function attach(list: FileList | null) {
    if (!list?.length) return
    setBusy(true)
    setErr('')
    for (const f of Array.from(list).slice(0, 10)) {
      const fd = new FormData()
      fd.append('file', f)
      fd.append('_payload', JSON.stringify({ alt: f.name }))
      const r = await fetch('/api/media', { method: 'POST', credentials: 'include', body: fd })
      const d = await r.json().catch(() => ({}))
      if (r.ok && d.doc) setFiles((x) => [...x, { id: d.doc.id, url: d.doc.url, name: d.doc.filename, mime: d.doc.mimeType, thumb: d.doc.sizes?.thumb?.url || null }])
      else setErr(T('الملف ده مش مسموح. ابعت صورة أو PDF أو فيديو.'))
    }
    setBusy(false)
  }

  async function send(e?: React.FormEvent) {
    e?.preventDefault()
    if (cur == null || (!text.trim() && !files.length)) return
    setBusy(true)
    const r = await fetch(`/api/messages/thread/${cur}`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ body: text, files: files.map((f) => f.id) }) })
    setBusy(false)
    if (!r.ok) return setErr(T('الرسالة ماتبعتتش، جرّب تاني.'))
    setText('')
    setFiles([])
    loadThread(cur)
    loadThreads()
  }

  const time = (s: string) => new Date(s).toLocaleTimeString(dateLocale(lang), { hour: '2-digit', minute: '2-digit' })
  const day = (s: string) => new Date(s).toLocaleDateString(dateLocale(lang), { day: 'numeric', month: 'short' })
  const nameOf = (t: Thread) => (t.own ? T('الإدارة') : t.name || '—')
  const shown = (threads || []).filter((t) => !q || `${nameOf(t)} ${t.company || ''}`.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className={`ys-chat${cur != null ? ' has-cur' : ''}`}>
      <aside className="ys-chat-side">
        <h1>{T('المحادثات')}</h1>
        {(threads?.length || 0) > 6 && <input className="ys-chat-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder={T('دوّر على اسم')} aria-label={T('دوّر على اسم')} />}
        <ul>
          {threads === null && <li className="ys-empty">{T('بنحمّل…')}</li>}
          {threads?.length === 0 && <li className="ys-empty">{T('مفيش محادثات لسه. أول ما تضيف موظف أو مطوّر هتظهر محادثته هنا.')}</li>}
          {shown.map((t) => (
            <li key={t.id}>
              <button className={cur === t.id ? 'on' : ''} onClick={() => setCur(t.id)}>
                <span className={`av ${t.own ? 'team' : t.role}`}>{t.own ? 'J' : initials(t.name || '?')}</span>
                <span className="mid">
                  <b>{nameOf(t)}</b>
                  <small>{t.company ? `${t.company} · ` : t.role === 'staff' && !t.own ? `${T('موظف')} · ` : ''}{t.last ? `${t.last.mine ? T('انت: ') : ''}${t.last.body}` : T('لسه مفيش رسايل')}</small>
                </span>
                <span className="end">
                  {t.last && <time>{day(t.last.at)}</time>}
                  {t.unread > 0 && <i aria-label={`${t.unread} ${T('رسالة جديدة')}`}>{t.unread}</i>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </aside>

      <section className="ys-chat-main">
        {cur == null ? (
          <p className="ys-chat-pick">{T('اختار محادثة من الجنب.')}</p>
        ) : (
          <>
            <header>
              {(threads?.length || 0) > 1 && <button className="back" onClick={() => setCur(null)} aria-label={T('رجوع')}>→</button>}
              <div><b>{head ? (head.side === 'owner' ? T('الإدارة') : head.name) : '…'}</b>{head?.company && <small>{head.company}</small>}</div>
            </header>
            <div className="ys-chat-msgs" aria-live="polite">
              {msgs.length === 0 && <p className="ys-chat-pick">{T('ابدأ المحادثة. الرد بيوصل هنا، ولو محدش قراه في كام ساعة بيتبعت تنبيه بالإيميل.')}</p>}
              {msgs.map((m, i) => (
                <React.Fragment key={m.id}>
                  {(i === 0 || day(msgs[i - 1].at) !== day(m.at)) && <div className="d">{day(m.at)}</div>}
                  <div className={`m ${m.mine ? 'me' : 'them'}`}>
                    {!m.mine && head?.side === 'owner' && m.fromName && <span className="who">{m.fromName}</span>}
                    {m.request && <a className="rq" href={`/admin/requests?id=${m.request.id}`}>📋 {m.request.title}</a>}
                    {m.body && <p>{m.body}</p>}
                    {m.files.map((f) =>
                      f.mime?.startsWith('image/') ? (
                        <a key={f.id} href={f.url} target="_blank" rel="noreferrer"><img src={f.thumb || f.url} alt={f.name} loading="lazy" /></a>
                      ) : (
                        <a key={f.id} className="file" href={f.url} target="_blank" rel="noreferrer">📎 {f.name}</a>
                      ),
                    )}
                    <time>{time(m.at)}{m.mine && <span className={m.seen ? 'seen' : ''}>{m.seen ? ' ✓✓' : ' ✓'}</span>}</time>
                  </div>
                </React.Fragment>
              ))}
              <div ref={end} />
            </div>
            <form className="ys-chat-form" onSubmit={send}>
              {files.length > 0 && (
                <div className="att">
                  {files.map((f) => (
                    <span key={f.id}>{f.name}<button type="button" aria-label={T('شيل')} onClick={() => setFiles((x) => x.filter((y) => y.id !== f.id))}>×</button></span>
                  ))}
                </div>
              )}
              {err && <p className="err" role="alert">{err}</p>}
              <div className="row">
                <label className="clip" aria-label={T('ابعت صورة أو ملف')}>
                  📎<input type="file" multiple accept="image/*,application/pdf,video/mp4,video/webm" onChange={(e) => { attach(e.target.files); e.target.value = '' }} hidden />
                </label>
                <textarea
                  value={text}
                  rows={1}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() } }}
                  placeholder={T('اكتب رسالة')}
                  aria-label={T('اكتب رسالة')}
                />
                <button type="submit" disabled={busy || (!text.trim() && !files.length)}>{T('ابعت')}</button>
              </div>
            </form>
          </>
        )}
      </section>
    </div>
  )
}
