'use client'
import React, { useCallback, useEffect, useState } from 'react'
import { useAuth } from '@payloadcms/ui'

/** المستخدمين والصلاحيات: one simple page, like the old dashboard. List, add, edit, delete. */

const PERMS: { v: string; l: string }[] = [
  { v: 'projects', l: 'المشاريع' },
  { v: 'properties', l: 'الوحدات' },
  { v: 'posts', l: 'المقالات' },
  { v: 'catalog', l: 'المناطق والمطوّرين' },
  { v: 'media', l: 'الصور والملفات' },
  { v: 'leads_all', l: 'كل الليدز' },
  { v: 'leads_own', l: 'الليدز المسندة ليه بس' },
  { v: 'settings', l: 'إعدادات الموقع' },
]
const permLabel = (v: string) => PERMS.find((p) => p.v === v)?.l || v

type Staff = {
  id: number | string
  name?: string
  username?: string | null
  email?: string | null
  role?: string
  permissions?: string[] | null
  active?: boolean | null
}
type Draft = { id?: Staff['id']; name: string; username: string; password: string; role: string; permissions: string[]; active: boolean }

const INK = '#0D1411'
const LINE = '#D9DCDB'
const MUTED = '#5B6461'

function makePassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'
  const a = new Uint32Array(10)
  crypto.getRandomValues(a)
  return Array.from(a, (n) => chars[n % chars.length]).join('')
}

async function api(path: string, init?: RequestInit) {
  const r = await fetch(path, { credentials: 'include', headers: { 'Content-Type': 'application/json' }, ...init })
  const d = await r.json().catch(() => ({}))
  if (!r.ok) {
    const e = d?.errors?.[0]
    const field = e?.data?.errors?.[0]
    let msg = field?.message || e?.message || 'حصلت مشكلة، جرّب تاني.'
    if (/username/i.test(field?.path || '') || /username/i.test(msg)) msg = 'اسم المستخدم ده موجود قبل كده، اختار اسم تاني.'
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
  padding: '12px 14px',
  border: `1px solid ${LINE}`,
  borderRadius: 10,
  fontSize: 15,
  fontFamily: 'inherit',
  background: '#fff',
  color: INK,
}
const label: React.CSSProperties = { display: 'block', fontWeight: 600, margin: '16px 0 8px', fontSize: 14 }

export function StaffManager() {
  const { user } = useAuth() as { user: any }
  const [list, setList] = useState<Staff[] | null>(null)
  const [err, setErr] = useState('')
  const [draft, setDraft] = useState<Draft | null>(null)
  const [confirmDel, setConfirmDel] = useState<Staff['id'] | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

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
    return <Shell><p>الصفحة دي للمدير بس.</p></Shell>
  }

  const openNew = () => setDraft({ name: '', username: '', password: makePassword(), role: 'staff', permissions: [], active: true })
  const openEdit = (s: Staff) =>
    setDraft({ id: s.id, name: s.name || '', username: s.username || '', password: '', role: s.role || 'staff', permissions: s.permissions || [], active: s.active !== false })

  async function save() {
    if (!draft) return
    const isNew = draft.id == null
    if (!draft.name.trim()) return setErr('اكتب اسم الموظف.')
    if (!draft.username.trim()) return setErr('اكتب اسم المستخدم.')
    if (isNew && draft.password.length < 6) return setErr('كلمة السر لازم تبقى 6 حروف على الأقل.')
    setBusy(true)
    setErr('')
    const body: Record<string, unknown> = {
      name: draft.name.trim(),
      username: draft.username.trim(),
      role: draft.role,
      permissions: draft.role === 'admin' ? [] : draft.permissions,
      active: draft.active,
    }
    if (draft.password) body.password = draft.password
    try {
      if (isNew) await api('/api/users', { method: 'POST', body: JSON.stringify(body) })
      else await api(`/api/users/${draft.id}`, { method: 'PATCH', body: JSON.stringify(body) })
      setNote(draft.password ? `اتحفظ. ابعت للموظف: اسم المستخدم ${body.username} وكلمة السر ${draft.password}` : 'اتحفظ.')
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
      setNote('اتمسح الحساب.')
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
          <h1 style={{ margin: 0, fontSize: 28 }}>المستخدمين والصلاحيات</h1>
          <p style={{ margin: '6px 0 0', color: MUTED }}>كل موظف بيدخل باسم مستخدم وكلمة سر، وبيشوف الأقسام اللي انت تختارها بس.</p>
        </div>
        <button type="button" style={btn(true)} onClick={openNew}>+ إضافة موظف</button>
      </div>

      {note && (
        <p role="status" style={{ background: '#F2F4F3', border: `1px solid ${LINE}`, borderRadius: 10, padding: '12px 14px', margin: '0 0 16px', direction: 'rtl' }}>
          {note}{' '}
          <button type="button" onClick={() => setNote('')} style={{ ...btn(), padding: '4px 10px', fontSize: 12, marginInlineStart: 8 }}>تمام</button>
        </p>
      )}
      {err && !draft && <p role="alert" style={{ color: '#B42318' }}>{err}</p>}

      {list === null ? (
        <p style={{ color: MUTED }}>بنحمّل…</p>
      ) : (
        <div style={{ display: 'grid', gap: 12 }}>
          {list.map((s) => {
            const me = user && String(user.id) === String(s.id)
            const admin = s.role === 'admin'
            const off = s.active === false
            return (
              <div key={s.id} style={{ border: `1px solid ${LINE}`, borderRadius: 14, padding: 16, background: '#fff', opacity: off ? 0.6 : 1 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 17 }}>
                      {s.name || '—'}{' '}
                      <span style={{ fontSize: 12, fontWeight: 600, padding: '3px 10px', borderRadius: 999, background: admin ? INK : '#F2F4F3', color: admin ? '#fff' : INK, marginInlineStart: 6 }}>
                        {admin ? 'مدير' : 'موظف'}
                      </span>
                      {off && <span style={{ fontSize: 12, color: '#B42318', marginInlineStart: 8 }}>متوقف</span>}
                      {me && <span style={{ fontSize: 12, color: MUTED, marginInlineStart: 8 }}>(انت)</span>}
                    </div>
                    <div style={{ color: MUTED, marginTop: 4, direction: 'ltr', textAlign: 'right' }}>{s.username || s.email || '—'}</div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button type="button" style={btn()} onClick={() => openEdit(s)}>تعديل</button>
                    {!me && (
                      <button type="button" style={btn()} onClick={() => toggleActive(s)}>{off ? 'تشغيل' : 'إيقاف'}</button>
                    )}
                    {!me &&
                      (confirmDel === s.id ? (
                        <>
                          <button type="button" disabled={busy} style={{ ...btn(), borderColor: '#B42318', background: '#B42318', color: '#fff' }} onClick={() => remove(s.id)}>
                            متأكد، احذف
                          </button>
                          <button type="button" style={btn()} onClick={() => setConfirmDel(null)}>لا</button>
                        </>
                      ) : (
                        <button type="button" style={{ ...btn(), color: '#B42318' }} onClick={() => setConfirmDel(s.id)}>حذف</button>
                      ))}
                  </div>
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                  {admin ? (
                    <span style={{ color: MUTED, fontSize: 13 }}>كل الصلاحيات</span>
                  ) : (s.permissions || []).length ? (
                    (s.permissions || []).map((p) => (
                      <span key={p} style={{ fontSize: 13, padding: '4px 12px', borderRadius: 999, border: `1px solid ${LINE}` }}>{permLabel(p)}</span>
                    ))
                  ) : (
                    <span style={{ color: MUTED, fontSize: 13 }}>مالوش صلاحيات لسه</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {draft && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={(e) => e.target === e.currentTarget && !busy && setDraft(null)}
          style={{ position: 'fixed', inset: 0, background: 'rgba(13,20,17,.45)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}
        >
          <div style={{ background: '#fff', borderRadius: 16, padding: 24, width: '100%', maxWidth: 520, maxHeight: '90vh', overflowY: 'auto', direction: 'rtl' }}>
            <h2 style={{ margin: 0, fontSize: 22 }}>{draft.id == null ? 'إضافة موظف' : 'تعديل الموظف'}</h2>

            <label style={label} htmlFor="st-name">الاسم</label>
            <input id="st-name" style={input} value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="مثلاً: عمر نجيب" />

            <label style={label} htmlFor="st-user">اسم المستخدم (بيدخل بيه)</label>
            <input
              id="st-user"
              style={{ ...input, direction: 'ltr' }}
              value={draft.username}
              autoComplete="off"
              onChange={(e) => setDraft({ ...draft, username: e.target.value.replace(/\s+/g, '') })}
              placeholder="omar"
            />

            <label style={label} htmlFor="st-pass">{draft.id == null ? 'كلمة السر' : 'كلمة سر جديدة (سيبها فاضية لو مش هتغيرها)'}</label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="st-pass"
                style={{ ...input, direction: 'ltr' }}
                value={draft.password}
                autoComplete="new-password"
                onChange={(e) => setDraft({ ...draft, password: e.target.value })}
              />
              <button type="button" style={{ ...btn(), whiteSpace: 'nowrap' }} onClick={() => setDraft({ ...draft, password: makePassword() })}>
                اعمل كلمة سر
              </button>
            </div>

            <label style={label}>الدور</label>
            <div style={{ display: 'flex', gap: 8 }}>
              {[['staff', 'موظف'], ['admin', 'مدير (كل حاجة)']].map(([v, l]) => (
                <button key={v} type="button" aria-pressed={draft.role === v} style={{ ...btn(draft.role === v), flex: 1 }} onClick={() => setDraft({ ...draft, role: v })}>
                  {l}
                </button>
              ))}
            </div>

            {draft.role !== 'admin' && (
              <>
                <label style={label}>يقدر يضيف ويعدّل في</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                  {PERMS.map((p) => {
                    const on = draft.permissions.includes(p.v)
                    return (
                      <button
                        key={p.v}
                        type="button"
                        aria-pressed={on}
                        onClick={() =>
                          setDraft({ ...draft, permissions: on ? draft.permissions.filter((x) => x !== p.v) : PERMS.map((o) => o.v).filter((x) => x === p.v || draft.permissions.includes(x)) })
                        }
                        style={{ padding: '9px 16px', borderRadius: 999, border: `1px solid ${on ? INK : LINE}`, background: on ? INK : '#fff', color: on ? '#fff' : INK, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit' }}
                      >
                        {p.l}
                      </button>
                    )
                  })}
                </div>
                <p style={{ color: MUTED, fontSize: 13, margin: '10px 0 0' }}>الحذف وإدارة الموظفين للمدير بس.</p>
              </>
            )}

            {err && <p role="alert" style={{ color: '#B42318', margin: '16px 0 0' }}>{err}</p>}

            <div style={{ display: 'flex', gap: 8, marginTop: 24 }}>
              <button type="button" disabled={busy} style={{ ...btn(true), flex: 1, opacity: busy ? 0.6 : 1 }} onClick={save}>
                {busy ? 'بنحفظ…' : 'حفظ'}
              </button>
              <button type="button" disabled={busy} style={btn()} onClick={() => { setDraft(null); setErr('') }}>
                إلغاء
              </button>
            </div>
          </div>
        </div>
      )}
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return <div style={{ padding: 'calc(var(--base, 20px) * 2) var(--gutter-h, 24px)', maxWidth: 900, direction: 'rtl', color: INK }}>{children}</div>
}
