import { IcWhatsApp } from './Icons'
import { waLink } from '@/lib/format'

export function WhatsAppFloat({ number }: { number?: string | null }) {
  if (!number) return null
  return (
    <a className="wa-float" href={waLink(number, 'مرحباً، أرغب في الاستفسار عن مشاريعكم')} target="_blank" rel="noopener" aria-label="تواصل عبر واتساب">
      <IcWhatsApp style={{ width: 30, height: 30 }} />
    </a>
  )
}
