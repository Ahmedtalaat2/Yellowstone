import { safeJson, safeGaId, safePixelId, safeUrl } from '@/lib/security'
import type { Metadata } from 'next'
import { Cormorant_Garamond, IBM_Plex_Sans_Arabic, Outfit } from 'next/font/google'
import Script from 'next/script'
import React from 'react'
import { notFound } from 'next/navigation'
import { getSettings, noDbAtBuild } from '@/lib/payload'
import { isLang, langs, t } from '@/lib/i18n'
import '@fortawesome/fontawesome-svg-core/styles.css'
import '../styles.css'

const ar = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['400', '500', '600', '700'], variable: '--font-ar', display: 'swap' })
// only the thin line of the home title uses this weight, and the serif face sits low on the page: loaded when used, not before the page
const arLight = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['300'], variable: '--font-ar-light', display: 'swap', preload: false })
const latin = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-latin', display: 'swap', preload: false })

// logo word mark (modern geometric, Ahmed 2026-12-20)
const logoFont = Outfit({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-logo', display: 'swap' })

const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://jisrix.com'

export function generateStaticParams() {
  return noDbAtBuild ? [] : langs.map((lang) => ({ lang }))
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  const m = t(isLang(lang) ? lang : 'ar').meta
  return {
    metadataBase: new URL(site),
    title: { default: m.title, template: m.template },
    description: m.desc,
    openGraph: { type: 'website', locale: m.og, siteName: 'Jisrix Real Estate' },
    twitter: { card: 'summary_large_image' },
    alternates: { canonical: lang === 'en' ? '/en' : '/', languages: { ar: '/', en: '/en' } },
  }
}

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const s = await getSettings(lang)
  const gaId = safeGaId(s.gaId)
  const pixelId = safePixelId(s.metaPixelId)
  const org = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: 'Jisrix Real Estate',
    alternateName: 'جسركس العقارية',
    url: site,
    telephone: s.phone,
    email: s.email,
    address: { '@type': 'PostalAddress', streetAddress: s.address, addressLocality: 'Dubai', addressCountry: 'AE' },
    sameAs: [s.instagram, s.facebook, s.linkedin, s.youtube].map(safeUrl).filter(Boolean),
  }
  return (
    <html lang={lang} dir={lang === 'en' ? 'ltr' : 'rtl'} className={`${ar.variable} ${arLight.variable} ${latin.variable} ${logoFont.variable}${lang === 'en' ? ' en' : ''}`}>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJson(org) }} />
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${gaId}');`}</Script>
          </>
        )}
        {pixelId && (
          <Script id="fb" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${pixelId}');fbq('track','PageView');`}</Script>
        )}
      </body>
    </html>
  )
}
