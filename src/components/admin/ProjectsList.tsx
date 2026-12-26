'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@payloadcms/ui'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faEye, faMagnifyingGlass, faPen, faTrash } from '@fortawesome/free-solid-svg-icons'
import { useT } from './useT'
import { EstateTabs } from './EstateTabs'
import { BrochureButton } from './BrochureButton'

/** المشاريع: a clean table (cards on phones) with a one-tap "featured" switch, edit and delete. */

type Any = Record<string, any>
const LIMIT = 15
const STATUS: Record<string, string> = { offplan: 'على الخارطة', ready: 'جاهز للسكن', rent: 'للإيجار' }
const nameOf = (v: any) => (v && typeof v === 'object' ? v.name || v.title || '' : '')
const thumbOf = (p: Any) => p.heroImage?.sizes?.thumb?.url || p.heroImage?.url || ''

export function ProjectsList() {
  const { user } = useAuth() as { user: any }
  const { T, lang } = useT()
  const admin = user?.role === 'admin'
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<{ docs: Any[]; totalDocs: number; totalPages: number } | null>(null)
  const [err, setErr] = useState('')
  const [confirmDel, setConfirmDel] = useState<number | string | null>(null)
  const [busyId, setBusyId] = useState<number | string | null>(null)

  const load = useCallback(async () => {
    const sp = new URLSearchParams({ depth: '1', limit: String(LIMIT), page: String(page), sort: '-updatedAt', draft: 'true', locale: lang })
    if (q.trim()) sp.set('where[title][like]', q.trim())
    try {
      const r = await fetch(`/api/projects?${sp}`, { credentials: 'include' })
      if (!r.ok) throw new Error()
      setData(await r.json())
    } catch {
      setErr(T('حصلت مشكلة، جرّب تاني.'))
    }
  }, [page, q, lang]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const id = setTimeout(load, q ? 250 : 0)
    return () => clearTimeout(id)
  }, [load, q])

  async function toggleFeatured(p: Any) {
    setBusyId(p.id)
    setErr('')
    const next = !p.featured
    setData((d) => d && { ...d, docs: d.docs.map((x) => (x.id === p.id ? { ...x, featured: next } : x)) })
    try {
      const draft = p._status !== 'published'
      const r = await fetch(`/api/projects/${p.id}${draft ? '?draft=true' : ''}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ featured: next }),
      })
      if (!r.ok) throw new Error()
    } catch {
      setErr(T('حصلت مشكلة، جرّب تاني.'))
      setData((d) => d && { ...d, docs: d.docs.map((x) => (x.id === p.id ? { ...x, featured: !next } : x)) })
    } finally {
      setBusyId(null)
    }
  }

  async function remove(id: number | string) {
    setBusyId(id)
    try {
      const r = await fetch(`/api/projects/${id}`, { method: 'DELETE', credentials: 'include' })
      if (!r.ok) throw new Error()
      setConfirmDel(null)
      await load()
    } catch {
      setErr(T('حصلت مشكلة، جرّب تاني.'))
    } finally {
      setBusyId(null)
    }
  }

  const docs = data?.docs || []
  const total = data?.totalDocs || 0
  const pages = data?.totalPages || 1
  const from = total ? (page - 1) * LIMIT + 1 : 0
  const to = Math.min(page * LIMIT, total)
  const fmt = (d?: string) => (d ? new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(d)) : '')

  return (
    <>
    <EstateTabs />
    <div className="ys-plist">
      <div className="ys-plist-bar">
        <label className="ys-plist-search">
          <FontAwesomeIcon icon={faMagnifyingGlass} />
          <input value={q} onChange={(e) => { setQ(e.target.value); setPage(1) }} placeholder={T('ابحث باسم المشروع…')} aria-label={T('بحث')} />
        </label>
        <span className="ys-plist-actions"><BrochureButton /><a className="ys-plist-add" href="/admin/collections/projects/create">{T('+ إضافة مشروع')}</a></span>
      </div>

      {err && <p role="alert" className="ys-plist-err">{err}</p>}

      <div className="ys-plist-table" role="table">
        <div className="ys-plist-row ys-plist-th" role="row">
          <span role="columnheader">{T('المشروع')}</span>
          <span role="columnheader">{T('المنطقة')}</span>
          <span role="columnheader">{T('المطوّر')}</span>
          <span role="columnheader">{T('الحالة')}</span>
          <span role="columnheader" className="c">{T('مشروع مميز')}</span>
          <span role="columnheader" className="c">{T('النشر')}</span>
          <span role="columnheader" />
        </div>
        {data === null && <p className="ys-plist-empty">{T('بنحمّل…')}</p>}
        {data && docs.length === 0 && <p className="ys-plist-empty">{T('لا توجد نتائج.')}</p>}
        {docs.map((p) => {
          const edit = `/admin/collections/projects/${p.id}`
          const pub = p._status === 'published'
          return (
            <div key={p.id} className="ys-plist-row" role="row">
              <a href={edit} className="ys-plist-main" role="cell">
                {thumbOf(p) ? <img src={thumbOf(p)} alt="" /> : <span className="ph" />}
                <span className="t">
                  <b>{p.title || T('بدون اسم')}</b>
                  <small>{T('آخر تعديل')}: {fmt(p.updatedAt)}</small>
                </span>
              </a>
              <span role="cell" className="m" data-l={T('المنطقة')}>{nameOf(p.area) || '—'}</span>
              <span role="cell" className="m" data-l={T('المطوّر')}>{nameOf(p.developer) || '—'}</span>
              <span role="cell"><span className="ys-pill">{T(STATUS[p.status] || p.status || '—')}</span></span>
              <span role="cell" className="c">
                <button
                  type="button"
                  className={`ys-feat${p.featured ? ' on' : ''}`}
                  aria-pressed={!!p.featured}
                  disabled={busyId === p.id}
                  onClick={() => toggleFeatured(p)}
                  title={p.featured ? T('يظهر في الرئيسية') : T('مش مميز')}
                >
                  <FontAwesomeIcon icon={faCheck} />
                  <span className="ys-feat-l">{T('مشروع مميز')}</span>
                </button>
              </span>
              <span role="cell" className="c"><span className={`ys-pill ${pub ? 'pub' : 'draft'}`}>{pub ? T('منشور') : T('مسودة')}</span></span>
              <span role="cell" className="ys-plist-act">
                {confirmDel === p.id ? (
                  <>
                    <button type="button" className="danger solid" disabled={busyId === p.id} onClick={() => remove(p.id)}>{T('متأكد، احذف')}</button>
                    <button type="button" onClick={() => setConfirmDel(null)}>{T('لا')}</button>
                  </>
                ) : (
                  <>
                    {pub && p.slug && (
                      <a href={`${lang === 'en' ? '/en' : ''}/projects/${p.slug}`} target="_blank" rel="noreferrer" title={T('عرض في الموقع')} aria-label={T('عرض في الموقع')}>
                        <FontAwesomeIcon icon={faEye} />
                      </a>
                    )}
                    <a href={edit} title={T('تعديل')} aria-label={T('تعديل')}><FontAwesomeIcon icon={faPen} /></a>
                    {admin && (
                      <button type="button" className="danger" onClick={() => setConfirmDel(p.id)} title={T('حذف')} aria-label={T('حذف')}>
                        <FontAwesomeIcon icon={faTrash} />
                      </button>
                    )}
                  </>
                )}
              </span>
            </div>
          )
        })}
      </div>

      {total > 0 && (
        <nav className="ys-pager" aria-label="pages">
          <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>{T('السابق')}</button>
          {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
            <button key={n} type="button" className={n === page ? 'on' : ''} aria-current={n === page ? 'page' : undefined} onClick={() => setPage(n)}>{n}</button>
          ))}
          <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>{T('التالي')}</button>
          <span className="ys-pager-info">{from}–{to} {T('من أصل')} {total}</span>
        </nav>
      )}
    </div>
    </>
  )
}
