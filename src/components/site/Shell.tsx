import { getSettings } from '@/lib/payload'
import { mediaUrl } from '@/lib/format'
import { Footer } from './Footer'
import { Header } from './Header'
import { WhatsAppFloat } from './WhatsAppFloat'

export async function Shell({ children, transparent = false }: { children: React.ReactNode; transparent?: boolean }) {
  const s = await getSettings()
  const ph = mediaUrl(s.heroImage, 'hero')
  return (
    <>
      <Header whatsapp={s.whatsapp} transparent={transparent} />
      <main style={ph ? ({ '--ph-img': `url(${ph})` } as React.CSSProperties) : undefined}>{children}</main>
      <Footer s={s} />
      <WhatsAppFloat number={s.whatsapp} />
    </>
  )
}
