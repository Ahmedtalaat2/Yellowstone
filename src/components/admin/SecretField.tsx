'use client'
import React from 'react'
import { FieldLabel, useField } from '@payloadcms/ui'
import type { TextFieldClientComponent } from 'payload'

/** A key / secret box shown as dots (the eye button from PasswordEye shows it). */
export const SecretField: TextFieldClientComponent = ({ field, path }) => {
  const { value, setValue } = useField<string>({ path: path || field.name })
  return (
    <div className="field-type text">
      <FieldLabel label={field.label} path={path} />
      <div className="field-type__wrap">
        <input type="password" autoComplete="off" spellCheck={false} value={value || ''} onChange={(e) => setValue(e.target.value)} />
      </div>
    </div>
  )
}
