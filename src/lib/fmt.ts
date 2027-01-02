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
/** A lighter copy for phones, made and kept by the site's own image service. */
const phoneCopy = (url: string) => {
  const path = url.replace(/^https?:\/\/[^/]+/, '')
  return path.startsWith('/api/media/file/') && !path.includes('?') ? `/_next/image?url=${encodeURIComponent(path)}&w=640&q=75` : ''
}
/** "phone 640w, card 800w, hero 1920w" so phones download the 800px copy and big screens the large one. */
export const mediaSrcSet = (m?: number | Media | null) => {
  if (!m || typeof m === 'number' || !m.sizes) return undefined
  const parts = (['card', 'hero'] as const)
    .map((k) => m.sizes?.[k])
    .filter((x): x is { url: string; width: number } => Boolean(x?.url && x?.width))
    .map((x) => `${x.url} ${x.width}w`)
  const small = m.sizes.card?.url ? phoneCopy(m.sizes.card.url) : ''
  if (small) parts.unshift(`${small} 640w`)
  return parts.length > 1 ? parts.join(', ') : undefined
}
/** Result cards: the light copy for phones, the card size for the rest. */
export const cardSrcSet = (m?: number | Media | null) => {
  const url = mediaUrl(m, 'card')
  const small = typeof m === 'object' && m?.sizes?.card?.url ? phoneCopy(url) : ''
  return small ? `${small} 640w, ${url} 800w` : undefined
}
export const waLink = (number?: string | null, text?: string) =>
  `https://wa.me/${(number || '').replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`
