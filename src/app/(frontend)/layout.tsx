import type { Metadata } from 'next'
import { Cormorant_Garamond, IBM_Plex_Sans_Arabic } from 'next/font/google'
import Script from 'next/script'
import React from 'react'
import { getSettings } from '@/lib/payload'
import '@fortawesome/fontawesome-svg-core/styles.css'
import './styles.css'

const ar = IBM_Plex_Sans_Arabic({ subsets: ['arabic', 'latin'], weight: ['300', '400', '500', '600', '700'], variable: '--font-ar', display: 'swap' })
const latin = Cormorant_Garamond({ subsets: ['latin'], weight: ['500', '600'], variable: '--font-latin', display: 'swap' })

const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://yellowstonedxb.ae'

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: 'يلوستون العقارية | عقارات دبي والإمارات', template: '%s | يلوستون العقارية' },
  description: 'اكتشف أحدث المشاريع العقارية في دبي والإمارات من كبار المطوّرين: شقق وفلل على الخارطة وجاهزة للسكن، مع خطط سداد مرنة واستشارة مجانية.',
  openGraph: { type: 'website', locale: 'ar_AE', siteName: 'Yellowstone Real Estate' },
  twitter: { card: 'summary_large_image' },
  alternates: { canonical: '/' },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const s = await getSettings()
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
    <html lang="ar" dir="rtl" className={`${ar.variable} ${latin.variable}`}>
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
