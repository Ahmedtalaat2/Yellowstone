'use client'
import React, { useState } from 'react'
import { useAuth, useDocumentInfo } from '@payloadcms/ui'
import { useT } from './useT'

/** Sidebar button for developer accounts: they can't delete, they ask the team to. */
export function DevDeleteRequest() {
  const { user } = useAuth() as { user: { role?: string } | null }
  const { id, collectionSlug } = useDocumentInfo()
  const { T } = useT()
  const [state, setState] = useState<'idle' | 'ask' | 'busy' | 'done' | 'err'>('idle')
  const [msg, setMsg] = useState('')
  if (user?.role !== 'developer' || !id) return null
  const kind = collectionSlug === 'projects' ? 'project' : 'property'
  async function send() {
    setState('busy')
    const r = await fetch('/api/dev-requests/ask-delete', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, id }) })
    const d = await r.json().catch(() => ({}))
    if (r.ok) setState('done')
    else {
      setMsg(d.error || T('حصلت مشكلة، جرّب تاني.'))
      setState('err')
    }
  }
  return (
    <div className="ys-devdel">
      {state === 'done' ? (
        <p>{T('اتبعت طلب الحذف للإدارة. هيتمسح بعد موافقتهم.')}</p>
      ) : state === 'ask' || state === 'busy' ? (
        <>
          <p>{T('متأكد؟ هيتبعت طلب حذف للإدارة.')}</p>
          <div className="ys-devdel-row">
            <button type="button" className="danger" disabled={state === 'busy'} onClick={send}>{T('ابعت الطلب')}</button>
            <button type="button" onClick={() => setState('idle')}>{T('لا')}</button>
          </div>
        </>
      ) : (
        <button type="button" className="ghost" onClick={() => setState('ask')}>{T('اطلب حذف')}</button>
      )}
      {state === 'err' && <p className="err">{msg}</p>}
    </div>
  )
}
