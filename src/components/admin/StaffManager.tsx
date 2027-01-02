'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAuth } from '@payloadcms/ui'
import { AdminSelect } from './AdminSelect'
import { useT } from './useT'
import { tr } from './dict'

/** المستخدمين والصلاحيات: one simple page, like the old dashboard. List, add, edit, delete. */

const PERMS: { v: string; l: string }[] = [
  { v: 'projects', l: 'المشاريع' },
  { v: 'properties', l: 'الوحدات' },
  { v: 'posts', l: 'المقالات' },
  { v: 'catalog', l: 'المناطق والمطوّرين' },
  { v: 'media', l: 'الصور والملفات' },
  { v: 'clients', l: 'العملاء' },
  { v: 'settings', l: 'إعدادات الموقع' },
]
/** «العملاء» is one button for the whole section: leads, members and consultations. */
const GIVES: Record<string, string[]> = { clients: ['clients', 'leads_all'] }
const gives = (v: string) => GIVES[v] || [v]
const LABELS: Record<string, string> = { leads_all: 'كل الليدز', leads_own: 'الليدز المسندة ليه بس' }
const permLabel = (v: string, T: (s: string) => string) => T(PERMS.find((p) => p.v === v)?.l || LABELS[v] || v)

type Staff = {
  id: number | string
  name?: string
  username?: string | null
  email?: string | null
  role?: string
  permissions?: string[] | null
  active?: boolean | null
  developer?: number | string | { id: number | string } | null
}
type Draft = { id?: Staff['id']; name: string; username: string; password: string; role: string; permissions: string[]; active: boolean; developer: string; email: string }
const devId = (d: Staff['developer']) => (d && typeof d === 'object' ? String(d.id) : d != null ? String(d) : '')

const INK = '#07234B'
const LINE = '#D9DCDB'
const MUTED = '#5B6461'

let LANG = 'ar'
const TT = (a: string) => tr(LANG, a)

async function api(path: string, init?: RequestInit) {
  const r = await fetch(path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...init })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) {
    const e = d?.errors?.[0]
    const field = e?.data?.errors?.[0]
    let msg = field?.message || e?.message || TT('حصلت مشكلة، جرّب تاني.')
    if (/username/i.test(field?.path || '') || /username/i.test(msg)) msg = TT('اسم المستخدم ده موجود قبل كده، اختار اسم تاني.')
    throw new Error(msg)
  }
  return d
}

const btn = (primary = false): React.CSSProperties => ({
  padding: '10px 18px',
  borderRadius: 10,
  border: `1px solid ${primary ? INK : LINE}`,
  background: primary ? INK : '#fff',
  color: primary ? '#fff' : INK,
  fontSize: 14,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'inherit',
})
const input: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '8px 12px',
  height: 40,
  border: `1px solid ${LINE}`,
  borderRadius: 10,
  fontSize: 15,
  fontFamily: 'inherit',
  background: '#fff',
  color: INK,
}
const label: React.CSSProperties = { display: 'block', fontWeight: 600, margin: '0 0 6px', fontSize: 14 }

export function StaffManager() {
  const { user } = useAuth() as { user: any }
  const { T, lang } = useT()
  LANG = lang
  const [list, setList] = useState<Staff[] | null>(null)
  const [err, setErr] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [confirmDel, setConfirmDel] = useState<Staff['id'] | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const [devs, setDevs] = useState<{ id: number; name: string }[]>([])
  useEffect(() => {
    api('/api/developers?limit=500&depth=0&sort=name&select[name]=true').then((d) => setDevs(d.docs || [])).catch(() => {})
  }, [])

  const load = useCallback(async () => {
    try {
      const d = await api('/api/users?limit=200&depth=0&sort=createdAt')
      setList(d.docs || [])
    } catch (e) {
      setErr((e as Error).message)
    }
  }, [])
  useEffect(() => {
    load()
  }, [load])

  if (user && user.role !== 'admin') {
    return <Shell><p>{T('الصفحة دي للمدير بس.')}</p></Shell>
  }

  const openNew = () => setDraft({ name: '', username: '', password: '', role: 'staff', permissions: [], active: true, developer: '', email: '' })
  const openEdit = (s: Staff) =>
    setDraft({ id: s.id, name: s.name || '', username: s.username || '', password: '', role: s.role || 'staff', permissions: s.permissions || [], active: s.active !== false, developer: devId(s.developer), email: s.email || '' })

  async function save() {
    if (!draft) return
    const isNew = draft.id == null
    if (!draft.name.trim()) return setErr(T('اكتب اسم الموظف.'))
    if (!draft.username.trim()) return setErr(T('اكتب اسم المستخدم.'))
    if (isNew && draft.password.length < 6) return setErr(T('كلمة السر لازم تبقى 6 حروف على الأقل.'))
    if (draft.role === 'developer' && !draft.developer) return setErr(T('اختار شركة التطوير.'))
    setBusy(true)
    setErr('')
    const body: Record<string, unknown> = {
      name: draft.name.trim(),
      username: draft.username.trim(),
      email: draft.email.trim() || null,
      role: draft.role,
      permissions: draft.role === 'staff' ? draft.permissions : [],
      developer: draft.role === 'developer' ? Number(draft.developer) : null,
      active: draft.active,
    }
    if (draft.password) body.password = draft.password
    try {
      if (isNew) await api('/api/users', { method: 'POST', body: JSON.stringify(body) })
      else await api(`/api/users/${draft.id}`, { method: 'PATCH', body: JSON.stringify(body) })
      setNote(draft.password ? `${T('اتحفظ. ابعت للموظف: اسم المستخدم')} ${body.username} ${T('وكلمة السر')} ${draft.password}` : T('اتحفظ.'))
      setDraft(null)
      await load()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(id: Staff['id']) {
    setBusy(true)
    setErr('')
    try {
      await api(`/api/users/${id}`, { method: 'DELETE' })
      setConfirmDel(null)
      setNote(T('اتمسح الحساب.'))
      await load()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function toggleActive(s: Staff) {
    try {
      await api(`/api/users/${s.id}`, { method: 'PATCH', body: JSON.stringify({ active: s.active === false }) })
      await load()
    } catch (e) {
      setErr((e as Error).message)
    }
  }

  return (
    <Shell>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: 28 }}>{T('المستخدمين والصلاحيات')}</h1>
        </div>
        <button type="button" className="ys-staff-add" style={btn(true)} onClick={openNew}>{T('+ إضافة موظف')}</button>
      </div>

      {note && (
        <p role="status" style={{ background: '#F2F4F3', border: `1px solid ${LINE}`, borderRadius: 10, padding: '12px 14px', margin: '0 0 16px' }}>
          {note}{' '}
          <button type="button" onClick={() => setNote('')} style={{ ...btn(), padding: '4px 10px', fontSize: 12, marginInlineStart: 8 }}>{T('تمام')}</button>
        </p>
      )}
      {err && !draft && <p role="alert" style={{ color: '#B42318' }}>{err}</p>}

      {list === null ? (
        <p style={{ color: MUTED }}>{T('بنحمّل…')}</p>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {list.map((s) => {
            const me = user && String(user.id) === String(s.id)
            const admin = s.role === 'admin'
            const dev = s.role === 'developer'
            const off = s.active === false
            return (
              <div key={s.id} style={{ border: `1px solid ${LINE}`, borderRadius: 14, padding: 16, background: '#fff', opacity: off ? 0.6 : 1 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 17 }}>
                      {s.name || '—'}{' '}
                      <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: admin ? INK : '#F2F4F3', color: admin ? '#fff' : INK, marginInlineStart: 6 }}>
                        {admin ? T('مدير') : dev ? T('مطوّر') : T('موظف')}
                      </span>
                      {off && <span style={{ fontSize: 12, color: '#B42318', marginInlineStart: 8 }}>{T('متوقف')}</span>}
                      {me && <span style={{ fontSize: 12, color: MUTED, marginInlineStart: 8 }}>{T('(انت)')}</span>}
                    </div>
                    <div style={{ color: MUTED, marginTop: 4, unicodeBidi: 'plaintext' }}>{s.username || s.email || '—'}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" style={btn()} onClick={() => openEdit(s)}>{T('تعديل')}</button>
                    {!me && (
                      <button type="button" style={btn()} onClick={() => toggleActive(s)}>{off ? T('تشغيل') : T('إيقاف')}</button>
                    )}
                    {!me &&
                      (confirmDel === s.id ? (
                        <>
                          <button type="button" disabled={busy} style={{ ...btn(), borderColor: '#B42318', background: '#B42318', color: '#fff' }} onClick={() => remove(s.id)}>
                            {T('متأكد، احذف')}
                          </button>
                          <button type="button" style={btn()} onClick={() => setConfirmDel(null)}>{T('لا')}</button>
                        </>
                      ) : (
                        <button type="button" style={{ ...btn(), color: '#B42318' }} onClick={() => setConfirmDel(s.id)}>{T('حذف')}</button>
                      ))}
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                  {admin ? (
                    <span style={{ color: MUTED, fontSize: 13 }}>{T('كل الصلاحيات')}</span>
                  ) : dev ? (
                    <span style={{ color: MUTED, fontSize: 13 }}>{T('شركة التطوير:')} {devs.find((d) => String(d.id) === devId(s.developer))?.name || '—'} · {T('كل تعديل بيستنى موافقتكم')}</span>
                  ) : (s.permissions || []).length ? (
                    (s.permissions || []).filter((p) => p !== 'leads_all' || !s.permissions?.includes('clients')).map((p) => (
                      <span key={p} style={{ fontSize: 13, padding: '4px 12px', borderRadius: 999, border: `1px solid ${LINE}` }}>{permLabel(p, T)}</span>
                    ))
                  ) : (
                    <span style={{ color: MUTED, fontSize: 13 }}>{T('مالوش صلاحيات لسه')}</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {draft && typeof document !== 'undefined' && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && !busy && setDraft(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(13,20,17,.45)', zIndex: 100000, display: 'flex', justifyContent: 'flex-end' }}
        >
          <div className="ys-staff-panel" style={{ background: '#fff', padding: '24px 24px 20px', width: '100%', maxWidth: 480, height: '100dvh', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 16, boxShadow: '0 0 40px rgba(13,20,17,.18)' }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>{draft.id == null ? T('إضافة موظف') : T('تعديل الموظف')}</h2>

            <div>
            <label style={label} htmlFor="st-name">{T('الاسم')}</label>
            <input id="st-name" style={input} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder={T('مثلاً: عمر نجيب')} />
            </div>

            <div>
            <label style={label} htmlFor="st-user">{T('اسم المستخدم (بيدخل بيه)')}</label>
            <input
              id="st-user"
              style={{ ...input, direction: 'ltr' }}
              value={draft.username}
              autoComplete="off"
              onChange={(e) => setDraft({ ...draft, username: e.target.value.replace(/\s+/g, '') })}
              placeholder="omar"
            />
            </div>

            <div>
            <label style={label} htmlFor="st-mail">{T('الإيميل (اختياري، للتنبيهات)')}</label>
            <input
              id="st-mail"
              type="email"
              style={{ ...input, direction: 'ltr' }}
              value={draft.email}
              autoComplete="off"
              onChange={(e) => setDraft({ ...draft, email: e.target.value })}
              placeholder="name@company.com"
            />
            </div>

            <div>
            <label style={label} htmlFor="st-pass">{draft.id == null ? T('كلمة السر') : T('كلمة سر جديدة (سيبها فاضية لو مش هتغيرها)')}</label>
            <div style={{ position: 'relative' }}>
            <input
              id="st-pass"
              type="password"
              style={{ ...input, direction: 'ltr' }}
              value={draft.password}
              autoComplete="new-password"
              onChange={(e) => setDraft({ ...draft, password: e.target.value })}
            />
            </div>
            </div>

            <div>
            <label style={label}>{T('الدور')}</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[['staff', T('موظف')], ['admin', T('مدير (كل حاجة)')], ['developer', T('مطوّر')]].map(([v, l]) => (
                <button key={v} type="button" aria-pressed={draft.role === v} style={{ ...btn(draft.role === v), flex: 1 }} onClick={() => setDraft({ ...draft, role: v })}>
                  {l}
                </button>
              ))}
            </div>
            </div>

            {draft.role === 'developer' && (
              <div>
                <label style={label}>{T('شركة التطوير')}</label>
                <AdminSelect value={String(draft.developer || '')} options={devs.map((d) => ({ v: String(d.id), l: d.name }))} label={T('شركة التطوير')} placeholder={T('اختار…')} onChange={(v) => setDraft({ ...draft, developer: v })} />
                <p style={{ color: MUTED, fontSize: 13, margin: '6px 0 0' }}>{T('يشوف ويعدّل بيانات الشركة دي ومشاريعها ووحداتها بس. مش بيشوف العملاء، وأي إضافة أو تعديل أو حذف بيستنى موافقتكم.')}</p>
              </div>
            )}

            {draft.role === 'staff' && (
              <div>
                <label style={label}>{T('يقدر يضيف ويعدّل في')}</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {PERMS.map((p) => {
                    const on = gives(p.v).every((x) => draft.permissions.includes(x))
                    return (
                      <button
                        key={p.v}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setDraft({ ...draft, permissions: on ? draft.permissions.filter((x) => !gives(p.v).includes(x)) : [...new Set([...draft.permissions, ...gives(p.v)])] })
                        }
                        style={{ padding: '7px 14px', borderRadius: 999, border: `1px solid ${on ? INK : LINE}`, background: on ? INK : '#fff', color: on ? '#fff' : INK, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}
                      >
                        {T(p.l)}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {err && <p role="alert" style={{ color: '#B42318', margin: 0 }}>{err}</p>}

            <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
              <button type="button" disabled={busy} style={{ ...btn(true), flex: 1, opacity: busy ? 0.6 : 1 }} onClick={save}>
                {busy ? T('بنحفظ…') : T('حفظ')}
              </button>
              <button type="button" disabled={busy} style={btn()} onClick={() => { setDraft(null); setErr('') }}>
                {T('إلغاء')}
              </button>
            </div>
          </div>
        </div>
      , document.body)}
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div className="ys-staff" style={{ color: INK }}>{children}</div>
}
