'use client'
import { useField, useFormFields } from '@payloadcms/ui'
import React from 'react'
import { useT } from './useT'

const OPTIONS: { v: string; l: string }[] = [
  { v: 'projects', l: 'المشاريع' },
  { v: 'properties', l: 'الوحدات' },
  { v: 'posts', l: 'المقالات' },
  { v: 'catalog', l: 'المناطق والمطوّرين' },
  { v: 'media', l: 'الصور والملفات' },
  { v: 'leads_all', l: 'كل الليدز' },
  { v: 'leads_own', l: 'الليدز المسندة ليه بس' },
  { v: 'clients', l: 'المسجلين والاستشارات' },
  { v: 'settings', l: 'إعدادات الموقع' },
]

/** The manager picks what an employee can add and edit by tapping buttons. */
export function PermissionChips({ path }: { path?: string }) {
  const { value, setValue } = useField<string[]>({ path: path || 'permissions' })
  const role = useFormFields(([f]) => f?.role?.value)
  const { T } = useT()
  if (role === 'admin') return null
  const on = new Set(value || [])
  const toggle = (v: string) => {
    const next = new Set(on)
    if (next.has(v)) next.delete(v)
    else next.add(v)
    setValue(OPTIONS.map((o) => o.v).filter((x) => next.has(x)))
  }
  return (
    <div className="field-type" style={{ marginBottom: 24 }}>
      <label className="field-label" style={{ display: 'block', marginBottom: 10 }}>{T('يقدر يضيف ويعدّل في')}</label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        {OPTIONS.map((o) => {
          const active = on.has(o.v)
          return (
            <button
              key={o.v}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(o.v)}
              style={{
                padding: '10px 18px',
                borderRadius: 999,
                border: '1px solid ' + (active ? '#0D1411' : '#D9DCDB'),
                background: active ? '#0D1411' : '#fff',
                color: active ? '#fff' : '#0D1411',
                fontSize: 14,
                cursor: 'pointer',
              }}
            >
              {T(o.l)}
            </button>
          )
        })}
      </div>
      <p style={{ color: 'var(--theme-elevation-500)', marginTop: 10, fontSize: 13 }}>{T('الحذف والمستخدمين للمدير بس.')}</p>
    </div>
  )
}
