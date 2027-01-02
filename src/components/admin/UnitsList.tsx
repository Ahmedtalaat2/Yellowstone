'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@payloadcms/ui'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faClone, faEye, faMagnifyingGlass, faPen, faTrash } from '@fortawesome/free-solid-svg-icons'
import { AdminSelect } from './AdminSelect'
import { EstateTabs } from './EstateTabs'
import { useT } from './useT'

/**
 * الوحدات: a table you edit in place (price + availability), with bulk status change and "copy unit".
 * Ahmed: everything from the admin, no outside sheet; change 3 prices without opening 3 pages.
 */

type Any = Record<string, any>
const LIMIT = 25
const AVAIL: [string, string][] = [['available', 'متاح'], ['reserved', 'محجوز'], ['sold', 'تم البيع'], ['rented', 'تم التأجير']]
const PURPOSE: Record<string, string> = { sale: 'بيع', rent: 'إيجار' }
const nameOf = (v: any) => (v && typeof v === 'object' ? v.name || v.title || '' : '')
const thumbOf = (p: Any) => p.heroImage?.sizes?.thumb?.url || p.heroImage?.url || ''
const idOf = (v: any) => (v && typeof v === 'object' ? v.id : v)

export function UnitsList() {
  const { user } = useAuth() as { user: any }
  const { T, lang } = useT()
  const admin = user?.role === 'admin'
  const [q, setQ] = useState('')
  const [purpose, setPurpose] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<{ docs: Any[]; totalDocs: number; totalPages: number } | null>(null)
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [picked, setPicked] = useState<Set<number | string>>(new Set())
  const [busy, setBusy] = useState<number | string | null>(null)
  const [confirmDel, setConfirmDel] = useState<number | string | null>(null)

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ depth: '1', limit: String(LIMIT), page: String(page), sort: '-updatedAt', draft: 'true', locale: lang })
    if (q.trim()) sp.set('where[or][0][title][like]', q.trim()), sp.set('where[or][1][refNo][like]', q.trim())
    if (purpose) sp.set('where[purpose][equals]', purpose)
    try {
      const r = await fetch(`/api/properties?${sp}`, { credentials: 'include' })
      if (!r.ok) throw new Error()
      setData(await r.json())
    } catch {
      setMsg({ ok: false, text: T('حصلت مشكلة، جرّب تاني.') })
    }
  }, [page, q, purpose, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const id = setTimeout(load, q ? 250 : 0)
    return () => clearTimeout(id)
  }, [load, q])

  async function patch(p: Any, body: Any) {
    // developer accounts only ever save drafts (the change waits for approval)
    const draft = p._status !== 'published' || user?.role === 'developer'
    const r = await fetch(`/api/properties/${p.id}${draft ? '?draft=true' : ''}`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
    if (!r.ok) {
      const j = await r.json().catch(() => ({}))
      throw new Error(j?.errors?.[0]?.message || T('حصلت مشكلة، جرّب تاني.'))
    }
  }

  async function save(p: Any, body: Any) {
    setBusy(p.id)
    setMsg(null)
    const before = data
    setData((d) => d && { ...d, docs: d.docs.map((x) => (x.id === p.id ? { ...x, ...body } : x)) })
    try {
      await patch(p, body)
      setMsg({ ok: true, text: T('اتحفظ ✓') })
    } catch (e) {
      setData(before)
      setMsg({ ok: false, text: (e as Error).message })
    } finally {
      setBusy(null)
    }
  }

  async function bulk(availability: string) {
    if (!availability || !picked.size) return
    setMsg(null)
    const docs = (data?.docs || []).filter((d) => picked.has(d.id))
    let ok = 0
    for (const d of docs) {
      try { await patch(d, { availability }); ok++ } catch {}
    }
    setPicked(new Set())
    setMsg({ ok: ok === docs.length, text: `${T('اتغيّر')} ${ok} / ${docs.length}` })
    await load()
  }

  async function duplicate(p: Any) {
    setBusy(p.id)
    setMsg(null)
    try {
      const r = await fetch(`/api/properties/${p.id}?depth=0&draft=true&locale=ar`, { credentials: 'include' })
      const src = await r.json()
      const { id, createdAt, updatedAt, slug, refNo, _status, likes, ...rest } = src
      for (const k of ['area', 'project', 'developer', 'heroImage']) if (rest[k]) rest[k] = idOf(rest[k])
      // list rows (photos, features, amenities, nearby) get new ids: the old ones belong to the first unit and the save is refused
      for (const [k, v] of Object.entries(rest)) if (Array.isArray(v)) rest[k] = v.map((row: Any) => { if (!row || typeof row !== 'object') return row; const { id: _old, ...r } = row; return r })
      if (Array.isArray(rest.gallery)) rest.gallery = rest.gallery.map((g: Any) => ({ image: idOf(g.image) }))
      // the Arabic form holds everything, the English inputs included
      rest.title = `${src.title || ''} (نسخة)`
      if (rest.titleEn) rest.titleEn = `${rest.titleEn} (copy)`
      const c = await fetch('/api/properties?draft=true&locale=ar', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...rest, _status: 'draft' }),
      })
      const j = await c.json()
      if (!c.ok) throw new Error(j?.errors?.[0]?.message || T('حصلت مشكلة، جرّب تاني.'))
      window.location.href = `/admin/collections/properties/${j.doc.id}`
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message })
      setBusy(null)
    }
  }

  async function remove(id: number | string) {
    setBusy(id)
    try {
      const r = await fetch(`/api/properties/${id}`, { method: 'DELETE', credentials: 'include' })
      if (!r.ok) throw new Error()
      setConfirmDel(null)
      await load()
    } catch {
      setMsg({ ok: false, text: T('حصلت مشكلة، جرّب تاني.') })
    } finally {
      setBusy(null)
    }
  }

  const docs = data?.docs || []
  const total = data?.totalDocs || 0
  const pages = data?.totalPages || 1
  const allPicked = docs.length > 0 && docs.every((d) => picked.has(d.id))
  const toggle = (id: number | string) => setPicked((s) => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n })

  return (
    <>
    <EstateTabs />
    <div className="ys-plist ys-ulist">
      <div className="ys-plist-bar">
        <label className="ys-plist-search">
          <FontAwesomeIcon icon={faMagnifyingGlass} />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder={T('ابحث باسم الوحدة أو الرقم المرجعي…')} aria-label={T('بحث')} />
        </label>
        <div className="ys-seg" role="group" aria-label={T('بيع أو إيجار')}>
          {[['', 'الكل'], ['sale', 'بيع'], ['rent', 'إيجار']].map(([v, l]) => (
            <button key={v} type="button" className={purpose === v ? 'on' : ''} aria-pressed={purpose === v} onClick={() => { setPurpose(v); setPage(1) }}>{T(l)}</button>
          ))}
        </div>
        <span className="ys-plist-actions"><a className="ys-plist-add" href="/admin/collections/properties/create">{T('+ إضافة وحدة')}</a></span>
      </div>

      {picked.size > 0 && (
        <div className="ys-bulk" role="region" aria-label={T('تعديل جماعي')}>
          <b>{picked.size} {T('محددين')}</b>
          <span className="ys-bulk-set">
            {T('غيّر الحالة لـ')}
            <AdminSelect value="" options={AVAIL.map(([v, l]) => ({ v, l: T(l) }))} label={T('غيّر الحالة لـ')} onChange={bulk} />
          </span>
          <button type="button" onClick={() => setPicked(new Set())}>{T('إلغاء التحديد')}</button>
        </div>
      )}

      {msg && <p role={msg.ok ? 'status' : 'alert'} className={msg.ok ? 'ys-plist-ok' : 'ys-plist-err'}>{msg.text}</p>}

      <div className="ys-plist-table" role="table">
        <div className="ys-plist-row ys-plist-th" role="row">
          <span role="columnheader" className="c"><input type="checkbox" checked={allPicked} onChange={() => setPicked(allPicked ? new Set() : new Set(docs.map((d) => d.id)))} aria-label={T('تحديد الكل')} /></span>
          <span role="columnheader">{T('الوحدة')}</span>
          <span role="columnheader">{T('المشروع / المنطقة')}</span>
          <span role="columnheader">{T('السعر (درهم)')}</span>
          <span role="columnheader">{T('الحالة')}</span>
          <span role="columnheader" className="c">{T('النشر')}</span>
          <span role="columnheader" />
        </div>
        {data === null && <p className="ys-plist-empty">{T('بنحمّل…')}</p>}
        {data && docs.length === 0 && <p className="ys-plist-empty">{T('لا توجد نتائج.')}</p>}
        {docs.map((p) => {
          const edit = `/admin/collections/properties/${p.id}`
          const pub = p._status === 'published'
          return (
            <div key={p.id} className="ys-plist-row" role="row">
              <span role="cell" className="c"><input type="checkbox" checked={picked.has(p.id)} onChange={() => toggle(p.id)} aria-label={T('تحديد')} /></span>
              <a href={edit} className="ys-plist-main" role="cell">
                {thumbOf(p) ? <img src={thumbOf(p)} alt="" /> : <span className="ph" />}
                <span className="t">
                  <b>{p.title || T('بدون اسم')}</b>
                  <small>{T(PURPOSE[p.purpose] || '')}{p.bedrooms != null ? ` · ${p.bedrooms === 0 ? T('استوديو') : `${p.bedrooms} ${T('غرف')}`}` : ''}{p.size ? ` · ${p.size} ${T('قدم²')}` : ''}</small>
                </span>
              </a>
              <span role="cell" className="m" data-l={T('المشروع / المنطقة')}>{nameOf(p.project) || nameOf(p.area) || '—'}</span>
              <span role="cell">
                <input
                  className="ys-inline"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  defaultValue={p.price ?? ''}
                  key={`${p.id}-${p.price}`}
                  disabled={busy === p.id}
                  aria-label={T('السعر (درهم)')}
                  onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
                  onBlur={(e) => {
                    const v = e.target.value === '' ? null : Number(e.target.value)
                    if (v !== (p.price ?? null)) save(p, { price: v })
                  }}
                />
              </span>
              <span role="cell">
                <AdminSelect value={p.availability || 'available'} options={AVAIL.map(([v, l]) => ({ v, l: T(l) }))} disabled={busy === p.id} label={T('الحالة')} onChange={(v) => save(p, { availability: v })} />
              </span>
              <span role="cell" className="c"><span className={`ys-pill ${pub ? 'pub' : 'draft'}`}>{pub ? T('منشور') : T('مسودة')}</span></span>
              <span role="cell" className="ys-plist-act">
                {confirmDel === p.id ? (
                  <>
                    <button type="button" className="danger solid" disabled={busy === p.id} onClick={() => remove(p.id)}>{T('متأكد، احذف')}</button>
                    <button type="button" onClick={() => setConfirmDel(null)}>{T('لا')}</button>
                  </>
                ) : (
                  <>
                    {pub && p.slug && (
                      <a href={`${lang === 'en' ? '/en' : ''}/properties/${p.slug}`} target="_blank" rel="noreferrer" title={T('عرض في الموقع')} aria-label={T('عرض في الموقع')}><FontAwesomeIcon icon={faEye} /></a>
                    )}
                    <button type="button" disabled={busy === p.id} onClick={() => duplicate(p)} title={T('انسخ الوحدة')} aria-label={T('انسخ الوحدة')}><FontAwesomeIcon icon={faClone} /></button>
                    <a href={edit} title={T('تعديل')} aria-label={T('تعديل')}><FontAwesomeIcon icon={faPen} /></a>
                    {admin && (
                      <button type="button" className="danger" onClick={() => setConfirmDel(p.id)} title={T('حذف')} aria-label={T('حذف')}><FontAwesomeIcon icon={faTrash} /></button>
                    )}
                  </>
                )}
              </span>
            </div>
          )
        })}
      </div>

      {total > LIMIT && (
        <nav className="ys-pager" aria-label="pages">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>{T('السابق')}</button>
          <span className="ys-pager-info">{page} / {pages}</span>
          <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>{T('التالي')}</button>
        </nav>
      )}
    </div>
    </>
  )
}
