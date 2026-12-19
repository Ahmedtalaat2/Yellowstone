'use client'
import { useState } from 'react'
import { useLang } from '../site/LangProvider'
import { tp2 } from '@/lib/i18n-platform'
import { useMember } from './MemberProvider'

/** Units page: "أبلغني عند طرح وحدات مشابهة" → saves the current filters; n8n e-mails new matches. */
export function SaveSearch({ query, label }: { query: string; label: string }) {
  const lang = useLang()
  const x = tp2(lang).acct
  const { member, login, setMember } = useMember()
  const [done, setDone] = useState(false)
  const save = async () => {
    const r = await fetch('/api/members/prefs', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ saveSearch: { query, label } }) })
    if (r.ok) { setMember((await r.json()).member); setDone(true) }
  }
  const already = member?.savedSearches?.some((s) => s.query === query.replace(/^\?/, ''))
  if (done || already) return <span className="pf-saved" role="status">{x.searchSaved}</span>
  return (
    <button type="button" className="pf-cmp" onClick={() => (member ? save() : login({ title: x.saveTitle, sub: x.saveSub, then: save }))}>
      <span aria-hidden="true">🔔</span> {x.saveSearch}
    </button>
  )
}
