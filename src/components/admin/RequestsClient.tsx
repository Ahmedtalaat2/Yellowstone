'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { useT } from './useT'
import { dateLocale } from './dict'

type Req = { id: number; kind: 'project' | 'property' | 'developer'; action: 'create' | 'update' | 'delete'; targetId: number; title: string; status: string; reason?: string | null; updatedAt: string; developer?: { name?: string } | null; decidedAt?: string | null }
type Row = { field: string; before: string; after: string }
type Diff = { gone: boolean; rows: Row[]; publicUrl?: string | null }

const KIND: Record<string, string> = { project: 'مشروع', property: 'وحدة', developer: 'بيانات الشركة' }
const ACTION: Record<string, string> = { create: 'إضافة', update: 'تعديل', delete: 'حذف' }
const EDIT: Record<string, string> = { project: '/admin/collections/projects/', property: '/admin/collections/properties/', developer: '/admin/collections/developers/' }

/** Approvals list: before / after for every request, approve, or reject with a reason the developer sees. */
export function RequestsClient({ reviewer, dev }: { reviewer: boolean; dev: boolean }) {
  const { T, lang } = useT()
  const [tab, setTab] = useState<'pending' | 'approved' | 'rejected'>('pending')
  const [list, setList] = useState<Req[] | null>(null)
  const [open, setOpen] = useState<Req | null>(null)
  const [diff, setDiff] = useState<Diff | null>(null)
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    setList(null)
    const r = await fetch(`/api/dev-requests?where[status][equals]=${tab}&sort=-updatedAt&limit=100&depth=1`, { credentials: 'include' })
    const d = await r.json().catch(() => ({}))
    setList(d.docs || [])
  }, [tab])
  useEffect(() => {
    load()
  }, [load])

  // open the one in ?id= (link from the e-mail)
  useEffect(() => {
    const id = Number(new URLSearchParams(window.location.search).get('id'))
    if (id && list && !open) {
      const x = list.find((r) => r.id === id)
      if (x) show(x)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list])

  async function show(r: Req) {
    setOpen(r)
    setDiff(null)
    setReason('')
    setErr('')
    const res = await fetch(`/api/dev-requests/${r.id}/diff?locale=${lang}`, { credentials: 'include' })
    setDiff(await res.json().catch(() => ({ gone: true, rows: [] })))
  }

  async function decide(approve: boolean) {
    if (!open) return
    if (!approve && !reason.trim()) return setErr(T('اكتب سبب الرفض علشان المطوّر يعرف يصلّح إيه.'))
    setBusy(true)
    setErr('')
    const r = await fetch(`/api/dev-requests/${open.id}/decide`, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ approve, reason }) })
    const d = await r.json().catch(() => ({}))
    setBusy(false)
    if (!r.ok) return setErr(d.error || T('حصلت مشكلة، جرّب تاني.'))
    setOpen(null)
    load()
  }

  const when = (s: string) => new Date(s).toLocaleString(dateLocale(lang), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

  return (
    <div className="ys-req">
      <header className="ys-req-head">
        <div>
          <h1>{dev ? T('طلباتي') : T('طلبات المطورين')}</h1>
          <p>{dev ? T('أي إضافة أو تعديل أو حذف بتعمله بيستنى موافقة الإدارة. هنا تشوف حالة كل طلب.') : T('كل اللي المطورين ضافوه أو عدّلوه أو طلبوا يمسحوه. مفيش حاجة بتتنشر غير لما توافق.')}</p>
        </div>
      </header>
      <div className="ys-req-tabs" role="tablist">
        {(['pending', 'approved', 'rejected'] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => { setTab(t); setOpen(null) }}>
            {T(t === 'pending' ? 'مستني' : t === 'approved' ? 'اتوافق عليه' : 'اترفض')}
          </button>
        ))}
      </div>

      <div className={`ys-req-body${open ? ' has-open' : ''}`}>
        <ul className="ys-req-list">
          {list === null && <li className="ys-empty">{T('بنحمّل…')}</li>}
          {list?.length === 0 && <li className="ys-empty">{tab === 'pending' ? T('مفيش طلبات مستنية. 👌') : T('مفيش حاجة هنا لسه.')}</li>}
          {list?.map((r) => (
            <li key={r.id}>
              <button className={open?.id === r.id ? 'on' : ''} onClick={() => show(r)}>
                <span className={`ys-req-act ${r.action}`}>{T(ACTION[r.action])}</span>
                <b>{r.title || '—'}</b>
                <small>{T(KIND[r.kind])}{!dev && r.developer?.name ? ` · ${r.developer.name}` : ''} · {when(r.updatedAt)}</small>
                {r.status === 'rejected' && r.reason && <em>{T('السبب:')} {r.reason}</em>}
              </button>
            </li>
          ))}
        </ul>

        {open && (
          <section className="ys-req-panel" aria-label={open.title}>
            <div className="ys-req-panel-head">
              <div>
                <span className={`ys-req-act ${open.action}`}>{T(ACTION[open.action])} {T(KIND[open.kind])}</span>
                <h2>{open.title}</h2>
              </div>
              <button className="ys-req-x" aria-label={T('إغلاق')} onClick={() => setOpen(null)}>×</button>
            </div>
            {!diff ? (
              <p className="ys-empty">{T('بنحمّل…')}</p>
            ) : diff.gone ? (
              <p className="ys-empty">{T('العنصر ده اتمسح.')}</p>
            ) : open.action === 'delete' ? (
              <p className="ys-req-del">{T('المطوّر طالب يمسح ده من الموقع. لو وافقت هيتمسح نهائي.')}</p>
            ) : diff.rows.length === 0 ? (
              <p className="ys-empty">{T('مفيش اختلاف عن النسخة المنشورة.')}</p>
            ) : (
              <div className="ys-req-diff" role="table">
                <div role="row" className="h"><span role="columnheader">{T('الخانة')}</span><span role="columnheader">{T('قبل')}</span><span role="columnheader">{T('بعد')}</span></div>
                {diff.rows.map((x) => (
                  <div role="row" key={x.field}>
                    <span role="cell" className="f">{x.field}</span>
                    <span role="cell" className="b">{x.before || '—'}</span>
                    <span role="cell" className="a">{x.after || '—'}</span>
                  </div>
                ))}
              </div>
            )}
            <a className="ys-req-link" href={`${EDIT[open.kind]}${open.targetId}`}>{T('افتح الصفحة كاملة')}</a>

            {open.status === 'pending' && reviewer && (
              <div className="ys-req-decide">
                <textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder={T('ملاحظة أو سبب الرفض (المطوّر هيشوفها)')} rows={2} />
                {err && <p className="err" role="alert">{err}</p>}
                <div className="ys-req-btns">
                  <button className="ok" disabled={busy} onClick={() => decide(true)}>{T('موافقة ونشر')}</button>
                  <button className="no" disabled={busy} onClick={() => decide(false)}>{T('رفض')}</button>
                </div>
              </div>
            )}
            {open.status !== 'pending' && (
              <p className="ys-req-done">{T(open.status === 'approved' ? 'اتوافق عليه' : 'اترفض')}{open.decidedAt ? ` · ${when(open.decidedAt)}` : ''}{open.reason ? ` · ${open.reason}` : ''}</p>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
