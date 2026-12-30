'use client'
import React from 'react'
import { useFormFields } from '@payloadcms/ui'
import { useT } from './useT'

type Line = { role: string; content: string; at?: number }

/** On a member's page: what they are looking for, and their last messages in the site chat. */
export function MemberChat() {
  const { T, lang } = useT()
  const memory = useFormFields(([f]) => f.chatMemory?.value) as string | undefined
  const log = useFormFields(([f]) => f.chatLog?.value) as Line[] | undefined
  const lines = Array.isArray(log) ? log : []
  if (!memory && !lines.length) return null
  const day = new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-EG', { timeZone: 'Asia/Dubai', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })
  return (
    <div className="ys-int">
      <h3>{T('محادثته مع الشات')}</h3>
      {memory && <div className="ys-int-row"><b>{T('بيدوّر على إيه')}</b><p className="ys-mc-note" dir="auto">{memory}</p></div>}
      {lines.length > 0 && (
        <details className="ys-mc">
          <summary>{T('آخر رسايل')} ({lines.length})</summary>
          <div className="ys-mc-list">
            {lines.map((l, i) => (
              <div key={i} className={l.role === 'user' ? 'me' : ''}>
                <small>{T(l.role === 'user' ? 'العميل' : 'الشات')}{l.at ? ` · ${day.format(l.at)}` : ''}</small>
                <p dir="auto">{l.content}</p>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  )
}
