import { IcWhatsApp } from './Icons'
import { waLink } from '@/lib/format'
import { t, type Lang } from '@/lib/i18n'

export function WhatsAppFloat({ number, lang = 'ar' }: { number?: string | null; lang?: Lang }) {
  if (!number) return null
  const w = t(lang).wa
  return (
    <a className="wa-float" href={waLink(number, w.hello)} target="_blank" rel="noopener" aria-label={w.label}>
      <IcWhatsApp style={{ width: 30, height: 30 }} />
    </a>
  )
}
