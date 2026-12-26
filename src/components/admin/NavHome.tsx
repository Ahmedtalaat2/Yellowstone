'use client'
import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useAuth } from '@payloadcms/ui'
import { has, isAdmin, isDev } from '../../access'
import { useEstateSections } from './EstateTabs'
import { useT } from './useT'

function Item({ id, href, label, active, badge }: { id: string; href: string; label: string; active: boolean; badge?: number }) {
  return (
    <Link id={id} href={href} className={`nav__link ys-nav-home${active ? ' is-active' : ''}`} prefetch={false}>
      {active && <div className="nav__link-indicator" />}
      <span className="nav__link-label">{label}</span>
      {badge ? <b className="ys-nav-badge" aria-label={String(badge)}>{badge}</b> : null}
    </Link>
  )
}

/** Extra links at the top of the sidebar: home + analytics (manager only). */
export function NavHome() {
  const path = usePathname() || ''
  const { user } = useAuth()
  const { T } = useT()
  const u = user as any
  const reviewer = has(u, 'projects')
  const dev = isDev(u)
  const estate = useEstateSections()
  // badges: unread chat messages + requests waiting (refreshed every 30 s and on page change)
  const [unread, setUnread] = useState(0)
  const [pending, setPending] = useState(0)
  useEffect(() => {
    if (!u) return
    let off = false
    const tick = () => {
      fetch('/api/messages/unread', { credentials: 'include' }).then((r) => r.json()).then((d) => !off && setUnread(d.count || 0)).catch(() => {})
      if (reviewer || dev) fetch('/api/dev-requests/pending-count', { credentials: 'include' }).then((r) => r.json()).then((d) => !off && setPending(d.count || 0)).catch(() => {})
    }
    tick()
    const t = setInterval(tick, 30000)
    return () => {
      off = true
      clearInterval(t)
    }
  }, [u?.id, reviewer, dev, path])
  return (
    <>
      <Item id="nav-home" href="/admin" label={T('الرئيسية')} active={path === '/admin' || path === '/admin/'} />
      {estate[0] && <Item id="nav-estate" href={`/admin/collections/${estate[0][0]}`} label={T('العقارات')} active={estate.some(([slug]) => path.startsWith(`/admin/collections/${slug}`))} />}
      {isAdmin(user as any) && <Item id="nav-analytics" href="/admin/analytics" label={T('الإحصائيات')} active={path.startsWith('/admin/analytics')} />}
      {isAdmin(user as any) && <Item id="nav-market" href="/admin/market" label={T('أرقام السوق')} active={path.startsWith('/admin/market')} />}
      {has(user as any, 'leads_all', 'leads_own', 'clients') && (
        <Item id="nav-clients" href={has(user as any, 'leads_all', 'leads_own') ? '/admin/collections/leads' : '/admin/collections/members'} label={T('العملاء')} active={/^\/admin\/collections\/(leads|members|consultations)/.test(path)} />
      )}
      {(reviewer || dev) && <Item id="nav-requests" href="/admin/requests" label={dev ? T('طلباتي') : T('طلبات المطورين')} active={path.startsWith('/admin/requests')} badge={pending} />}
      {u && <Item id="nav-chats" href="/admin/chats" label={T('المحادثات')} active={path.startsWith('/admin/chats')} badge={unread} />}
      {dev && u?.developer && <Item id="nav-company" href={`/admin/collections/developers/${typeof u.developer === 'object' ? u.developer.id : u.developer}`} label={T('بيانات شركتي')} active={path.startsWith('/admin/collections/developers')} />}
    </>
  )
}
