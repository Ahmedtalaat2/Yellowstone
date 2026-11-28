import type { Media } from '@/payload-types'
import { featureOptions, propertyTypeOptions, statusOptions } from '@/collections/Projects'
import { postCategories } from '@/collections/Posts'
import { t, type Lang } from './i18n'

const nf = new Intl.NumberFormat('en-US')

export const formatPrice = (n?: number | null, lang: Lang = 'ar') =>
  n ? (lang === 'en' ? `AED ${nf.format(n)}` : `${nf.format(n)} درهم`) : t(lang).card.priceOnRequest
export const formatNumber = (n?: number | null) => (n || n === 0 ? nf.format(n) : '')

const pick = (opts: { label: { ar: string; en: string }; value: string }[], v?: string | null, lang: Lang = 'ar') =>
  opts.find((o) => o.value === v)?.label[lang] ?? ''

export const statusLabel = (v?: string | null, lang: Lang = 'ar') => pick(statusOptions as never, v, lang)
export const typeLabel = (v?: string | null, lang: Lang = 'ar') => pick(propertyTypeOptions as never, v, lang)
export const featureLabel = (v?: string | null, lang: Lang = 'ar') => pick(featureOptions as never, v, lang)
export const categoryLabel = (v?: string | null, lang: Lang = 'ar') => pick(postCategories as never, v, lang)

export const bedsLabel = (min?: number | null, max?: number | null, lang: Lang = 'ar') => {
  const u = t(lang).units
  const one = (n: number) => (n === 0 ? u.studio : `${n}`)
  if (min == null && max == null) return ''
  if (min != null && max != null && min !== max) return u.range(one(min), max)
  const n = (min ?? max) as number
  if (n === 0) return u.studio
  if (n === 1) return u.bed1
  if (n === 2) return u.bed2
  return u.beds(n)
}

export const sizeLabel = (a?: number | null, b?: number | null, lang: Lang = 'ar') => {
  const u = t(lang).units.sqft
  if (!a && !b) return ''
  if (a && b && a !== b) return `${nf.format(a)} - ${nf.format(b)} ${u}`
  return `${nf.format((a || b) as number)} ${u}`
}

export const mediaUrl = (m?: number | Media | null, size?: 'card' | 'hero' | 'thumb') => {
  if (!m || typeof m === 'number') return ''
  const s = size && m.sizes?.[size]?.url
  return (s || m.url || '') as string
}

export const waLink = (number?: string | null, text?: string) =>
  `https://wa.me/${(number || '').replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`

export const dateAr = (d?: string | null, lang: Lang = 'ar') =>
  d ? new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'ar-AE', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(d)) : ''
