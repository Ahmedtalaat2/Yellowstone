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
/** "card 800w, hero 1920w" so phones download the small copy and big screens the large one. */
export const mediaSrcSet = (m?: number | Media | null) => {
  if (!m || typeof m === 'number' || !m.sizes) return undefined
  const parts = (['thumb', 'card', 'hero'] as const)
    .map((k) => m.sizes?.[k])
    .filter((x): x is { url: string; width: number } => Boolean(x?.url && x?.width))
    .map((x) => `${x.url} ${x.width}w`)
  return parts.length > 1 ? parts.join(', ') : undefined
}
export const waLink = (number?: string | null, text?: string) =>
  `https://wa.me/${(number || '').replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`
