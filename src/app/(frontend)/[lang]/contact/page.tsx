import type { Metadata } from 'next'
import { getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { LeadForm } from '@/components/site/LeadForm'
import { IcClock, IcMail, IcPhone, IcPin, IcWhatsApp } from '@/components/site/Icons'
import { waLink } from '@/lib/format'
import { asLang, lp, t } from '@/lib/i18n'

type LP = Promise<{ lang: string }>


export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const c = t(lang).contact
  return { title: c.title, description: c.metaDesc, alternates: { canonical: lp(lang, '/contact') } }
}

export default async function Contact({ params }: { params: LP }) {
  const lang = asLang((await params).lang)
  const c = t(lang).contact
  const s = await getSettings(lang)
  return (
    <Shell lang={lang}>
      <div className="page-head"><div className="container"><div className="kicker" style={{ color: 'var(--gold)' }}>Contact</div><h1>{c.title}</h1><p>{c.sub}</p></div></div>
      <div className="container contact">
        <div className="contact-info">
          {s.whatsapp && <a className="ci" href={waLink(s.whatsapp)} target="_blank" rel="noopener"><span className="ic" style={{ color: '#25D366' }}><IcWhatsApp /></span><div><small>{c.wa}</small><b>{c.waNow}</b></div></a>}
          {s.phone && <a className="ci" href={`tel:${s.phone.replace(/\s/g, '')}`}><span className="ic"><IcPhone /></span><div><small>{c.phone}</small><b className="ltr">{s.phone}</b>{s.phone2 && <> · <b className="ltr">{s.phone2}</b></>}</div></a>}
          {s.email && <a className="ci" href={`mailto:${s.email}`}><span className="ic"><IcMail /></span><div><small>{c.email}</small><b>{s.email}</b></div></a>}
          {s.address && <div className="ci"><span className="ic"><IcPin /></span><div><small>{c.address}</small><b>{s.address}</b></div></div>}
          {s.hours && <div className="ci"><span className="ic"><IcClock /></span><div><small>{c.hours}</small><b>{s.hours}</b></div></div>}
          <div className="map" style={{ height: 260 }}><iframe title={c.map} loading="lazy" src="https://www.google.com/maps?q=Citybank+Tower+Dubai+Healthcare+City&output=embed" /></div>
        </div>
        <div className="box">
          <h2 className="h2" style={{ fontSize: 28, marginBottom: 6 }}>{c.send}</h2>
          <p className="muted" style={{ marginBottom: 20 }}>{c.sendSub}</p>
          <LeadForm variant="contact" />
        </div>
      </div>
    </Shell>
  )
}
