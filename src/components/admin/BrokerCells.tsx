'use client'
import React from 'react'
import type { DefaultCellComponentProps } from 'payload'
import { useT } from './useT'

/** Brokers list: «ظاهر / مخفي» instead of true / false. */
export function ActiveCell({ cellData }: DefaultCellComponentProps) {
  const { T } = useT()
  return <span className={`nx-chip${cellData ? ' dark' : ''}`}>{T(cellData ? 'ظاهر' : 'مخفي')}</span>
}

/** Brokers list: a dash for an empty box, numbers read left to right. */
export function PlainCell({ cellData }: DefaultCellComponentProps) {
  return <bdi dir="auto">{cellData ? String(cellData) : '—'}</bdi>
}
