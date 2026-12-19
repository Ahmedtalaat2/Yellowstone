'use client'
import { useEffect, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHeart as faHeartSolid } from '@fortawesome/free-solid-svg-icons'
import { faHeart } from '@fortawesome/free-regular-svg-icons'
import { useLang, useT } from './LangProvider'
import { useMember } from '../platform/MemberProvider'
import { tp2 } from '@/lib/i18n-platform'

const KEY = 'ys-favs'
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }
const nf = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })

/**
 * Like heart on project cards. The count is real: each tap is stored in the database
 * (one like per browser), and the latest count is fetched when the card loads.
 */
export function FavButton({ id, title, likes = 0 }: { id: string; title: string; likes?: number | null }) {
  const [on, setOn] = useState(false)
  const [count, setCount] = useState<number>(likes || 0)
  const [busy, setBusy] = useState(false)
  const c = useT().card
  const acct = tp2(useLang()).acct
  const { member, login, toggleFav } = useMember() || ({} as ReturnType<typeof useMember>)

  useEffect(() => {
    setOn(read().includes(id))
    fetch(`/api/projects/likes?ids=${id}`, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d && typeof d[id] === 'number') setCount(d[id]) })
      .catch(() => {})
  }, [id])

  const toggle = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    if (busy) return
    const next = !on
    setOn(next); setCount((c) => Math.max(0, c + (next ? 1 : -1))); setBusy(true)
    try {
      const list = read().filter((x) => x !== id)
      if (next) list.push(id)
      localStorage.setItem(KEY, JSON.stringify(list))
    } catch {}
    try {
      const r = await fetch(`/api/projects/${id}/like`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ on: next }) })
      if (r.ok) { const d = await r.json(); if (typeof d.likes === 'number') setCount(d.likes) }
    } catch {}
    setBusy(false)
    // keep it in the member's account too (not signed in: offer the small sign-in window once)
    const pid = Number(id)
    if (member) toggleFav?.('project', pid, next).catch(() => {})
    else if (next && member === null && login) login({ title: acct.saveTitle, sub: acct.saveSub, then: () => toggleFav('project', pid, true) })
  }

  return (
    <button type="button" className={`fav${on ? ' on' : ''}`} data-fav={id} aria-pressed={on} aria-label={on ? c.unlike(title) : c.like(title)} onClick={toggle}>
      <span className="fav-i">
        <FontAwesomeIcon icon={faHeart} className="fav-o" aria-hidden="true" />
        <FontAwesomeIcon icon={faHeartSolid} className="fav-s" aria-hidden="true" />
      </span>
      <span className="fav-n" aria-live="polite">{nf.format(count)}</span>
    </button>
  )
}
