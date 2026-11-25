import type { Media } from '@/payload-types'
import { featureOptions, propertyTypeOptions, statusOptions } from '@/collections/Projects'
import { postCategories } from '@/collections/Posts'

const nf = new Intl.NumberFormat('en-US')

export const formatPrice = (n?: number | null) => (n ? `${nf.format(n)} درهم` : 'السعر عند الطلب')
export const formatNumber = (n?: number | null) => (n || n === 0 ? nf.format(n) : '')

const ar = (opts: { label: { ar: string }; value: string }[], v?: string | null) =>
  opts.find((o) => o.value === v)?.label.ar ?? ''

export const statusLabel = (v?: string | null) => ar(statusOptions as never, v)
export const typeLabel = (v?: string | null) => ar(propertyTypeOptions as never, v)
export const featureLabel = (v?: string | null) => ar(featureOptions as never, v)
export const categoryLabel = (v?: string | null) => ar(postCategories as never, v)

export const bedsLabel = (min?: number | null, max?: number | null) => {
  const one = (n: number) => (n === 0 ? 'استوديو' : `${n}`)
  if (min == null && max == null) return ''
  if (min != null && max != null && min !== max) return `${one(min)} - ${max} غرف`
  const n = (min ?? max) as number
  if (n === 0) return 'استوديو'
  if (n === 1) return 'غرفة نوم'
  if (n === 2) return 'غرفتين نوم'
  return `${n} غرف نوم`
}

export const sizeLabel = (a?: number | null, b?: number | null) => {
  if (!a && !b) return ''
  if (a && b && a !== b) return `${nf.format(a)} - ${nf.format(b)} قدم²`
  return `${nf.format((a || b) as number)} قدم²`
}

export const mediaUrl = (m?: number | Media | null, size?: 'card' | 'hero' | 'thumb') => {
  if (!m || typeof m === 'number') return ''
  const s = size && m.sizes?.[size]?.url
  return (s || m.url || '') as string
}

export const waLink = (number?: string | null, text?: string) =>
  `https://wa.me/${(number || '').replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const dateAr = (d?: string | null) =>
  d ? new Intl.DateTimeFormat('ar-AE', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d)) : ''
