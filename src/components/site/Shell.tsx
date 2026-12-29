import { getSettings } from '@/lib/payload'
import { mediaUrl } from '@/lib/format'
import { Footer } from './Footer'
import { Header } from './Header'
import { WhatsAppFloat } from './WhatsAppFloat'
import { LangProvider } from './LangProvider'
import { Tracker } from './Tracker'
import { CompareBar } from '../platform/CompareBar'
import { MemberProvider } from '../platform/MemberProvider'
import { PrivacyBar } from '../platform/PrivacyBar'
import { ChatWidget } from '../platform/ChatWidget'
import type { Lang } from '@/lib/i18n'

export async function Shell({ children, transparent = false, lang = 'ar' }: { children: React.ReactNode; transparent?: boolean; lang?: Lang }) {
  const s = await getSettings(lang)
  const ph = mediaUrl(s.heroImage, 'hero')
  return (
    <LangProvider lang={lang}>
      <MemberProvider>
      <Header whatsapp={s.whatsapp} transparent={transparent} lang={lang} />
      <main style={ph ? ({ '--ph-img': `url(${ph})` } as React.CSSProperties) : undefined}>{children}</main>
      <Footer s={s} lang={lang} />
      <WhatsAppFloat number={s.whatsapp} lang={lang} />
      <CompareBar />
      <Tracker lang={lang} />
      <ChatWidget whatsapp={s.whatsapp} />
      <PrivacyBar />
      </MemberProvider>
    </LangProvider>
  )
}
