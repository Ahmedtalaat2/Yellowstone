import type { Metadata } from 'next'
import { Cormorant_Garamond, IBM_Plex_Sans_Arabic } from 'next/font/google'
import Script from 'next/script'
import React from 'react'
import { notFound } from 'next/navigation'
import { getSettings } from '@/lib/payload'
import { isLang, langs, t } from '@/lib/i18n'
import '@fortawesome/fontawesome-svg-core/styles.css'
import '../styles.css'

const ar = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-ar', display: 'swap' })
const latin = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-latin', display: 'swap' })

const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://yellowstonedxb.ae'

export function generateStaticParams() {
  return langs.map((lang) => ({ lang }))
}

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { lang } = await params
  const m = t(isLang(lang) ? lang : 'ar').meta
  return {
    metadataBase: new URL(site),
    title: { default: m.title, template: m.template },
    description: m.desc,
    openGraph: { type: 'website', locale: m.og, siteName: 'Yellowstone Real Estate' },
    twitter: { card: 'summary_large_image' },
    alternates: { canonical: lang === 'en' ? '/en' : '/', languages: { ar: '/', en: '/en' } },
  }
}

export default async function RootLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params
  if (!isLang(lang)) notFound()
  const s = await getSettings(lang)
  const org = {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: 'Yellowstone Real Estate',
    alternateName: 'يلوستون العقارية',
    url: site,
    telephone: s.phone,
    email: s.email,
    address: { '@type': 'PostalAddress', streetAddress: s.address, addressLocality: 'Dubai', addressCountry: 'AE' },
    sameAs: [s.instagram, s.facebook, s.linkedin, s.youtube].filter(Boolean),
  }
  return (
    <html lang={lang} dir={lang === 'en' ? 'ltr' : 'rtl'} className={`${ar.variable} ${latin.variable}${lang === 'en' ? ' en' : ''}`}>
      <body>
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(org) }} />
        {s.gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${s.gaId}`} strategy="afterInteractive" />
            <Script id="ga" strategy="afterInteractive">{`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}gtag('js',new Date());gtag('config','${s.gaId}');`}</Script>
          </>
        )}
        {s.metaPixelId && (
          <Script id="fb" strategy="afterInteractive">{`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','${s.metaPixelId}');fbq('track','PageView');`}</Script>
        )}
      </body>
    </html>
  )
}
