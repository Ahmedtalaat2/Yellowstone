import type { Metadata } from 'next'
import { getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { LeadForm } from '@/components/site/LeadForm'
import { IcClock, IcMail, IcPhone, IcPin, IcWhatsApp } from '@/components/site/Icons'
import { waLink } from '@/lib/format'

export const metadata: Metadata = { title: 'تواصل معنا', description: 'تواصل مع فريق يلوستون العقارية في دبي لحجز معاينة أو استشارة مجانية.', alternates: { canonical: '/contact' } }

export default async function Contact() {
  const s = await getSettings()
  return (
    <Shell>
      <div className="page-head"><div className="container"><div className="kicker" style={{ color: 'var(--gold)' }}>Contact</div><h1>تواصل معنا</h1><p>فريقنا جاهز للرد على استفساراتك وترتيب معاينة في الوقت المناسب لك.</p></div></div>
      <div className="container contact">
        <div className="contact-info">
          {s.whatsapp && <a className="ci" href={waLink(s.whatsapp)} target="_blank" rel="noopener"><span className="ic" style={{ color: '#25D366' }}><IcWhatsApp /></span><div><small>واتساب</small><b>راسلنا الآن</b></div></a>}
          {s.phone && <a className="ci" href={`tel:${s.phone.replace(/\s/g, '')}`}><span className="ic"><IcPhone /></span><div><small>الهاتف</small><b className="ltr">{s.phone}</b>{s.phone2 && <> · <b className="ltr">{s.phone2}</b></>}</div></a>}
          {s.email && <a className="ci" href={`mailto:${s.email}`}><span className="ic"><IcMail /></span><div><small>البريد الإلكتروني</small><b>{s.email}</b></div></a>}
          {s.address && <div className="ci"><span className="ic"><IcPin /></span><div><small>العنوان</small><b>{s.address}</b></div></div>}
          {s.hours && <div className="ci"><span className="ic"><IcClock /></span><div><small>ساعات العمل</small><b>{s.hours}</b></div></div>}
          <div className="map" style={{ height: 260 }}><iframe title="موقع المكتب" loading="lazy" src="https://www.google.com/maps?q=Citybank+Tower+Dubai+Healthcare+City&output=embed" /></div>
        </div>
        <div className="box">
          <h2 className="h2" style={{ fontSize: 28, marginBottom: 6 }}>أرسل لنا رسالة</h2>
          <p className="muted" style={{ marginBottom: 20 }}>نرد عادةً خلال ساعات العمل في نفس اليوم.</p>
          <LeadForm variant="contact" />
        </div>
      </div>
    </Shell>
  )
}
