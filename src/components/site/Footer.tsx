import Link from 'next/link'
import type { SiteSetting } from '@/payload-types'
import { Logo } from './Logo'
import { mediaUrl } from '@/lib/format'
import { lp, t, type Lang } from '@/lib/i18n'
import { IcFacebook, IcInstagram, IcLinkedin, IcTiktok, IcYoutube } from './Icons'
import { safeUrl } from '@/lib/security'

export function Footer({ s, lang = 'ar' }: { s: SiteSetting; lang?: Lang }) {
  const f = t(lang).footer
  const L = (p: string) => lp(lang, p)
  const year = new Date().getFullYear()
  return (
    <footer className="footer glass-foot" style={mediaUrl(s.heroImage, 'thumb') ? ({ '--why-img': `url(${mediaUrl(s.heroImage, 'thumb')})` } as React.CSSProperties) : undefined}>
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo lang={lang} />
            <p style={{ marginTop: 16, lineHeight: 1.9 }}>
              {f.about}
            </p>
            <p className="latin" style={{ marginTop: 10, letterSpacing: '.12em', color: 'var(--brand-gold)' }}>Your Bridge to Dubai Property</p>
            {s.reraNumber && <p style={{ marginTop: 10 }}>{f.rera} <span className="ltr">{s.reraNumber}</span></p>}
            <div className="socials">
              {([
                ['Instagram', safeUrl(s.instagram), <IcInstagram key="i" />],
                ['Facebook', safeUrl(s.facebook), <IcFacebook key="f" />],
                ['LinkedIn', safeUrl(s.linkedin), <IcLinkedin key="l" />],
                ['TikTok', safeUrl(s.tiktok), <IcTiktok key="t" />],
              ] as const).map(([label, href, icon]) => href
                ? <a key={label} href={href} target="_blank" rel="noopener" aria-label={label}>{icon}</a>
                : <span key={label} className="soc-off" aria-label={label} title={label}>{icon}</span>)}
              {safeUrl(s.youtube) && <a href={safeUrl(s.youtube)!} target="_blank" rel="noopener" aria-label="YouTube"><IcYoutube /></a>}
            </div>
          </div>
          <div>
            <h4>{f.projects}</h4>
            <ul>
              <li><Link href={L('/projects?status=offplan')}>{f.offplan}</Link></li>
              <li><Link href={L('/projects?status=ready')}>{f.ready}</Link></li>
              <li><Link href={L('/projects?type=villa')}>{f.villas}</Link></li>
              <li><Link href={L('/projects?type=apartment')}>{f.apartments}</Link></li>
              <li><Link href={L('/projects?status=rent')}>{f.rent}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{f.company}</h4>
            <ul>
              <li><Link href={L('/areas')}>{t(lang).nav.areas}</Link></li>
              <li><Link href={L('/developers')}>{t(lang).nav.developers}</Link></li>
              <li><Link href={L('/blog')}>{t(lang).nav.blog}</Link></li>
              <li><Link href={L('/about')}>{t(lang).nav.about}</Link></li>
              <li><Link href={L('/contact')}>{f.contact}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{f.contact}</h4>
            <ul>
              {s.phone && <li><a className="ltr" href={`tel:${s.phone.replace(/\s/g, '')}`}>{s.phone}</a></li>}
              {s.phone2 && <li><a className="ltr" href={`tel:${s.phone2.replace(/\s/g, '')}`}>{s.phone2}</a></li>}
              {s.email && <li><a href={`mailto:${s.email}`}>{s.email}</a></li>}
              {s.address && <li>{s.address}</li>}
              {s.hours && <li className="muted" style={{ color: '#8f877c' }}>{s.hours}</li>}
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {year} <b className="foot-name">AHMED AL GAMAL</b>. {f.rights}</span>
        </div>
      </div>
    </footer>
  )
}
