'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { formatPrice } from '@/lib/fmt'
import { useMember } from './MemberProvider'

type U = { key: string; type: 'price' | 'project' | 'newUnit' | 'newProject'; title: string; href: string; date: string; before?: number | null; after?: number | null; pct?: number | null }

const ago = (d: string, en: boolean) => {
  const days = Math.floor((Date.now() - new Date(d).getTime()) / 864e5)
  if (days <= 0) return en ? 'today' : 'النهارده'
  if (days === 1) return en ? 'yesterday' : 'امبارح'
  return en ? `${days} days ago` : `من ${days} يوم`
}

/** Bell beside "حسابي": changes in what the client liked or follows, plus "complete your details" when name / phone are missing. */
export function NotifBell() {
  const lang = useLang()
  const en = lang === 'en'
  const { member } = useMember()
  const [data, setData] = useState<{ updates: U[]; missing: string[]; seenAt: string | null } | null>(null)
  const [open, setOpen] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  const load = useCallback(() => {
    fetch(`/api/members/updates?lang=${lang}`, { credentials: 'include', cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then(setData).catch(() => {})
  }, [lang])
  useEffect(() => { if (member) load() }, [member, load])
  useEffect(() => {
    if (!open) return
    const out = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', out)
    return () => document.removeEventListener('mousedown', out)
  }, [open])
  if (!member || !data) return null

  const missing = data.missing.filter((f) => (f === 'name' ? !member.name : !member.phone))
  const unread = data.updates.filter((u) => !data.seenAt || u.date > data.seenAt).length + (missing.length ? 1 : 0)
  const toggle = () => {
    setOpen((o) => !o)
    if (!open && unread) fetch('/api/members/updates-seen', { method: 'POST', credentials: 'include' }).then(() => setData((d) => (d ? { ...d, seenAt: new Date().toISOString() } : d))).catch(() => {})
  }
  const line = (u: U) => {
    if (u.type === 'price') return `${en ? 'Price changed' : 'السعر اتغيّر'}: ${formatPrice(u.before ?? null, lang)} ← ${formatPrice(u.after ?? null, lang)}`
    if (u.type === 'project') return `${en ? 'Project updated' : 'المشروع اتحدّث'}${u.pct != null ? ` · ${en ? 'completion' : 'الإنجاز'} ${u.pct}%` : ''}`
    if (u.type === 'newUnit') return `${en ? 'New unit' : 'وحدة جديدة'}${u.after ? ` · ${formatPrice(u.after, lang)}` : ''}`
    return `${en ? 'New project' : 'مشروع جديد'}${u.after ? ` · ${en ? 'from' : 'يبدأ من'} ${formatPrice(u.after, lang)}` : ''}`
  }

  return (
    <div className="notif" ref={box}>
      <button type="button" className="lang-btn notif-btn" aria-label={en ? 'Notifications' : 'الإشعارات'} aria-expanded={open} onClick={toggle}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
        {unread > 0 && <span className="notif-dot">{unread > 9 ? '9+' : unread}</span>}
      </button>
      {open && (
        <div className="notif-menu" role="dialog" aria-label={en ? 'Notifications' : 'الإشعارات'}>
          <b className="notif-h">{en ? 'Notifications' : 'الإشعارات'}</b>
          {missing.length > 0 && (
            <a className="notif-item notif-profile" href={`${lp(lang, '/account')}#profile`}>
              <span>{en ? 'Complete your details' : 'كمّل بياناتك'}</span>
              <small>{en ? `Add your ${missing.map((f) => (f === 'name' ? 'name' : 'phone number')).join(' and ')} so we can help you better.` : `ضيف ${missing.map((f) => (f === 'name' ? 'اسمك' : 'رقم موبايلك')).join(' و')} عشان نقدر نساعدك أكتر.`}</small>
            </a>
          )}
          {data.updates.length ? data.updates.slice(0, 12).map((u) => (
            <a key={u.key} className={`notif-item${!data.seenAt || u.date > data.seenAt ? ' new' : ''}`} href={lp(lang, u.href)}>
              <span>{u.title}</span>
              <small>{line(u)} · {ago(u.date, en)}</small>
            </a>
          )) : (
            <p className="notif-empty">{en ? 'Like projects or follow areas and developers, and every change shows here.' : 'اعمل ❤️ لمشروع أو تابع منطقة أو مطوّر، وأي تغيير هيظهرلك هنا.'}</p>
          )}
          <a className="notif-all" href={lp(lang, '/account')}>{en ? 'Open my account' : 'افتح حسابي'}</a>
        </div>
      )}
    </div>
  )
}
