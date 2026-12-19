/** Client-safe formatting helpers (no collection / server imports). */
import type { Media } from '@/payload-types'
import { propertyTypeOptions } from './options'
import { t, type Lang } from './i18n'

const nf = new Intl.NumberFormat('en-US')

export const formatPrice = (n?: number | null, lang: Lang = 'ar') =>
  n ? (lang === 'en' ? `AED ${nf.format(n)}` : `${nf.format(n)} درهم`) : t(lang).card.priceOnRequest
export const formatNumber = (n?: number | null) => (n || n === 0 ? nf.format(n) : '')
export const typeLabel = (v?: string | null, lang: Lang = 'ar') => propertyTypeOptions.find((o) => o.value === v)?.label[lang] ?? ''
export const mediaUrl = (m?: number | Media | null, size?: 'card' | 'hero' | 'thumb') => {
  if (!m || typeof m === 'number') return ''
  const s = size && m.sizes?.[size]?.url
  return (s || m.url || '') as string
}
export const waLink = (number?: string | null, text?: string) =>
  `https://wa.me/${(number || '').replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`
