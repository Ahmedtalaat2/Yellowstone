'use client'
import React, { useEffect, useState } from 'react'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useT } from './useT'
import { typeLabel } from '@/lib/fmt'

type Any = Record<string, any>

/** On a member's page: what they care about, from their visits and ❤️ (Ahmed's «نقط الاهتمام»). */
export function MemberInterests() {
  const { T, lang } = useT()
  const { id } = useDocumentInfo()
  const interests = useFormFields(([f]) => f.interests?.value) as Any | undefined
  const [names, setNames] = useState<Record<string, string>>({})
  useEffect(() => {
    if (!interests) return
    const load = async (col: string, list: Any[] = []) => {
      if (!list.length) return {}
      const sp = new URLSearchParams({ depth: '0', limit: '10', locale: lang })
      list.forEach((x, i) => sp.set(`where[id][in][${i}]`, String(x.id)))
      const r = await fetch(`/api/${col}?${sp}`, { credentials: 'include' }).then((x) => x.json()).catch(() => ({ docs: [] }))
      return Object.fromEntries((r.docs || []).map((d: Any) => [`${col}:${d.id}`, d.title || d.name]))
    }
    Promise.all([load('projects', interests.projects), load('areas', interests.areas), load('developers', interests.developers)]).then((x) => setNames(Object.assign({}, ...x)))
  }, [interests, lang])
  if (!id) return null
  if (!interests) return <p className="ys-muted">{T('لسه مفيش اهتمامات. بتتحسب من زياراته و❤️.')}</p>
  const row = (col: string, title: string, list: Any[] = []) =>
    list.length ? (
      <div className="ys-int-row">
        <b>{T(title)}</b>
        <div>{list.map((x) => <a key={x.id} href={`/admin/collections/${col}/${x.id}`} className="ys-int-chip">{names[`${col}:${x.id}`] || `#${x.id}`} <span>{x.score}</span></a>)}</div>
      </div>
    ) : null
  const fmt = (n: number) => new Intl.NumberFormat('en-US').format(n)
  return (
    <div className="ys-int">
      <h3>{T('اهتماماته')}</h3>
      {row('projects', 'المشاريع', interests.projects)}
      {row('areas', 'المناطق', interests.areas)}
      {row('developers', 'المطوّرين', interests.developers)}
      <div className="ys-int-row"><b>{T('بيدوّر على')}</b><div>
        {interests.purpose && <span className="ys-int-chip">{interests.purpose === 'rent' ? T('إيجار') : T('شراء')}</span>}
        {(interests.types || []).map((t: Any) => <span key={t.type} className="ys-int-chip">{typeLabel(t.type, lang === 'en' ? 'en' : 'ar') || t.type}</span>)}
        {interests.bedrooms != null && <span className="ys-int-chip">{interests.bedrooms === 0 ? T('استوديو') : `${interests.bedrooms} ${T('غرف')}`}</span>}
        {interests.budget && <span className="ys-int-chip" dir="ltr">AED {fmt(interests.budget.min)} – {fmt(interests.budget.max)}</span>}
      </div></div>
    </div>
  )
}
