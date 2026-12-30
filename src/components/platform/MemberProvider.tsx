'use client'
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { LoginSheet } from './LoginSheet'

export type Member = { id: number; email: string; name: string; phone: string; followAreas: number[]; followDevs: number[]; notifSeenAt: string | null; emailFrequency: string; favProperties: number[]; favProjects: number[]; savedSearches: { id: string; label: string; query: string }[] }
type Ctx = {
  member: Member | null | undefined // undefined = still loading
  setMember: (m: Member | null) => void
  /** Opens the sign-in sheet; `then` runs right after a successful sign-in (e.g. save the ❤️ they tapped). */
  login: (opts?: { title?: string; sub?: string; email?: string; then?: (m: Member) => void | Promise<void> }) => void
  toggleFav: (kind: 'property' | 'project', id: number, on: boolean) => Promise<void>
  follow: (kind: 'area' | 'developer', id: number, on: boolean) => Promise<void>
  logout: () => Promise<void>
}
const C = createContext<Ctx | null>(null)
export const useMember = () => useContext(C) as Ctx

export function MemberProvider({ children }: { children: React.ReactNode }) {
  const [member, setMember] = useState<Member | null | undefined>(undefined)
  const [sheet, setSheet] = useState<{ title?: string; sub?: string; email?: string } | null>(null)
  const after = useRef<((m: Member) => void | Promise<void>) | null>(null)

  useEffect(() => {
    fetch('/api/members/session', { credentials: 'include', cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { member: null }))
      .then((d) => setMember(d.member || null))
      .catch(() => setMember(null))
  }, [])

  const toggleFav = useCallback(async (kind: 'property' | 'project', id: number, on: boolean) => {
    const r = await fetch('/api/members/fav', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, id, on }) })
    if (r.ok) setMember((await r.json()).member)
  }, [])

  const follow = useCallback(async (kind: 'area' | 'developer', id: number, on: boolean) => {
    const r = await fetch('/api/members/follow', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, id, on }) })
    if (r.ok) setMember((await r.json()).member)
  }, [])

  const login: Ctx['login'] = useCallback((opts) => {
    after.current = opts?.then || null
    setSheet({ title: opts?.title, sub: opts?.sub, email: opts?.email })
  }, [])

  const logout = useCallback(async () => {
    await fetch('/api/members/logout', { method: 'POST', credentials: 'include' }).catch(() => {})
    setMember(null)
  }, [])

  return (
    <C.Provider value={{ member, setMember, login, toggleFav, follow, logout }}>
      {children}
      {sheet && (
        <LoginSheet
          title={sheet.title}
          sub={sheet.sub}
          email={sheet.email}
          onClose={() => { setSheet(null); after.current = null }}
          onDone={async (m) => {
            setMember(m)
            setSheet(null)
            const fn = after.current
            after.current = null
            if (fn) await fn(m)
          }}
        />
      )}
    </C.Provider>
  )
}
