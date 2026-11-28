import Link from 'next/link'
import type { SiteSetting } from '@/payload-types'
import { Logo } from './Logo'
import { mediaUrl } from '@/lib/format'
import { IcFacebook, IcInstagram, IcLinkedin, IcTiktok, IcYoutube } from './Icons'

export function Footer({ s }: { s: SiteSetting }) {
  const year = new Date().getFullYear()
  return (
    <footer className="footer glass-foot" style={mediaUrl(s.heroImage, 'hero') ? ({ '--why-img': `url(${mediaUrl(s.heroImage, 'hero')})` } as React.CSSProperties) : undefined}>
      <div className="container">
        <div className="footer-grid">
          <div>
            <Logo />
            <p style={{ marginTop: 16, lineHeight: 1.9 }}>
              شركة وساطة عقارية في دبي، نرافقك في البيع والشراء والتأجير والاستثمار بشفافية كاملة.
            </p>
            <p className="latin" style={{ marginTop: 10, letterSpacing: '.12em', color: 'var(--brand-gold)' }}>Building Empires, Connecting Worlds</p>
            {s.reraNumber && <p style={{ marginTop: 10 }}>رقم الترخيص (RERA): <span className="ltr">{s.reraNumber}</span></p>}
            <div className="socials">
              {([
                ['Instagram', s.instagram, <IcInstagram key="i" />],
                ['Facebook', s.facebook, <IcFacebook key="f" />],
                ['LinkedIn', s.linkedin, <IcLinkedin key="l" />],
                ['TikTok', s.tiktok, <IcTiktok key="t" />],
              ] as const).map(([label, href, icon]) => href
                ? <a key={label} href={href} target="_blank" rel="noopener" aria-label={label}>{icon}</a>
                : <span key={label} className="soc-off" aria-label={label} title={label}>{icon}</span>)}
              {s.youtube && <a href={s.youtube} target="_blank" rel="noopener" aria-label="YouTube"><IcYoutube /></a>}
            </div>
          </div>
          <div>
            <h4>المشاريع</h4>
            <ul>
              <li><Link href="/projects?status=offplan">مشاريع على الخارطة</Link></li>
              <li><Link href="/projects?status=ready">عقارات جاهزة للسكن</Link></li>
              <li><Link href="/projects?type=villa">فلل</Link></li>
              <li><Link href="/projects?type=apartment">شقق</Link></li>
              <li><Link href="/projects?status=rent">للإيجار</Link></li>
            </ul>
          </div>
          <div>
            <h4>الشركة</h4>
            <ul>
              <li><Link href="/areas">المناطق</Link></li>
              <li><Link href="/developers">المطوّرون</Link></li>
              <li><Link href="/blog">المدونة</Link></li>
              <li><Link href="/contact">تواصل معنا</Link></li>
            </ul>
          </div>
          <div>
            <h4>تواصل معنا</h4>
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
          <span>© {year} Yellowstone Real Estate. جميع الحقوق محفوظة.</span>
          <span>الأسعار وخطط السداد حسب بيانات المطوّر الرسمية وقابلة للتغيير.</span>
        </div>
      </div>
    </footer>
  )
}
