import type { Metadata } from 'next'
import { companyBrokers, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { IcWhatsApp } from '@/components/site/Icons'
import { mediaUrl, waLink } from '@/lib/format'
import { asLang, lp, t } from '@/lib/i18n'

type LP = Promise<{ lang: string }>

export const revalidate = 60

export async function generateMetadata({ params }: { params: LP }): Promise<Metadata> {
  const lang = asLang((await params).lang)
  const a = t(lang).about
  return { title: a.title, description: a.metaDesc, alternates: { canonical: lp(lang, '/about') } }
}

export default async function About({ params }: { params: LP }) {
  const lang = asLang((await params).lang)
  const a = t(lang).about
  const h = t(lang).home
  const s = await getSettings(lang)
  const story = String(s.aboutStory || '').split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)
  const team = await companyBrokers(lang)
  return (
    <Shell lang={lang}>
      <div className="container about">
        <header className="about-head">
          <h1>{a.title}</h1>
          <p className="about-intro">{s.aboutIntro || a.intro}</p>
        </header>

        {(story.length > 0 || s.reraNumber) && (
          <div className="about-row">
            {story.length > 0 && (
              <section className="about-story">
                <h2>{a.story}</h2>
                {story.map((para, i) => <p key={i}>{para}</p>)}
              </section>
            )}
            {s.reraNumber && (
              <aside className="about-license">
                <small>{a.licensed}</small>
                <b>{a.rera}</b>
                <span className="ltr num">{s.reraNumber}</span>
                <p>{a.reraSub}</p>
              </aside>
            )}
          </div>
        )}

        <section className="about-sec">
          <h2>{a.values}</h2>
          <div className="about-values">
            {h.why.map(([title, text], i) => (
              <div key={i}><span>0{i + 1}</span><b>{title}</b><p>{text}</p></div>
            ))}
          </div>
        </section>

        {team.length > 0 && (
          <section className="about-sec">
            <h2>{a.team}</h2>
            <div className="team">
              {team.map((m) => {
                const img = mediaUrl(m.photo as never, 'card')
                return (
                  <figure key={m.id}>
                    {img ? <img src={img} alt={m.name} loading="lazy" /> : <span className="team-av">{m.name.trim().charAt(0)}</span>}
                    <figcaption><b>{m.name}</b>{m.role && <small>{m.role}</small>}{m.brn && <small> · <bdi dir="ltr">BRN {m.brn}</bdi></small>}</figcaption>
                  </figure>
                )
              })}
            </div>
          </section>
        )}

        {s.whatsapp && (
          <section className="about-cta">
            <div><b>{a.cta}</b><p>{a.ctaSub}</p></div>
            <a className="btn btn-wa" href={waLink(s.whatsapp)} target="_blank" rel="noopener"><IcWhatsApp /> {a.ctaBtn}</a>
          </section>
        )}
      </div>
    </Shell>
  )
}
