'use client'
import { useField, useFormFields } from '@payloadcms/ui'
import React, { useState } from 'react'
import { useT } from './useT'

const chars = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const make = () => {
  const a = new Uint32Array(10)
  crypto.getRandomValues(a)
  return Array.from(a, (n) => chars[n % chars.length]).join('')
}

/** "اعمل واحدة": makes a password, fills both password boxes and shows it so the manager can copy it. */
export function PasswordMaker() {
  const { setValue: setPw } = useField<string>({ path: 'password' })
  const { setValue: setConfirm } = useField<string>({ path: 'confirm-password' })
  const id = useFormFields(([f]) => f?.id?.value)
  const [pw, setShown] = useState('')
  const { T } = useT()
  if (id) return null // only on "add employee"; existing accounts use "تغيير كلمة المرور"
  return (
    <div style={{ margin: '0 0 24px', display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
      <button
        type="button"
        className="btn btn--style-secondary btn--size-small"
        style={{ margin: 0 }}
        onClick={() => {
          const p = make()
          setPw(p)
          setConfirm(p)
          setShown(p)
        }}
      >
        {T('اعمل كلمة سر')}
      </button>
      {pw ? (
        <span>
          {T('كلمة السر')}: <b style={{ direction: 'ltr', display: 'inline-block', userSelect: 'all', fontFamily: 'monospace', fontSize: 15 }}>{pw}</b> · {T('انسخها وابعتها للموظف')}
        </span>
      ) : (
        <span style={{ color: 'var(--theme-elevation-500)' }}>{T('8 حروف على الأقل، حروف وأرقام.')}</span>
      )}
    </div>
  )
}
