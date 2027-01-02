import { EagerImg } from '@/components/site/EagerImg'
import { onlyTranslated } from '@/lib/payload'
import Link from 'next/link'
import { companyBrokers, getPayloadClient, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { Skyline } from '@/components/site/Skyline'
import { SearchBar } from '@/components/site/SearchBar'
import { PropertyCard } from '@/components/site/PropertyCard'
import { ProjectCard } from '@/components/site/ProjectCard'
import { portrait } from '@/components/site/TeamCard'
import { TeamReel } from '@/components/site/TeamReel'
import { PostCard } from '@/components/site/PostCard'
import { LeadForm } from '@/components/site/LeadForm'
import { mediaUrl } from '@/lib/format'
import { asLang, lp, t } from '@/lib/i18n'

export const revalidate = 60

export default async function Home({ params }: { params: Promise<{ lang: string }> }) {
  const lang = asLang((await params).lang)
  const h = t(lang).home
  const L = (x: string) => lp(lang, x)
  const payload = await getPayloadClient()
  const s = await getSettings(lang)
  const [featured, areas, posts, projCount, devCount, areaCount, units, devs, people] = await Promise.all([
    payload.find({ collection: 'projects', overrideAccess: false, where: { featured: { equals: true } }, limit: 8, depth: 1, sort: ['sortOrder', '-createdAt'], locale: lang }),
    payload.find({ collection: 'areas', limit: 5, depth: 1, sort: '-featured', locale: lang }),
    payload.find({ collection: 'posts', overrideAccess: false, limit: 6, depth: 1, sort: '-publishedAt', locale: lang }),
    payload.count({ collection: 'projects', overrideAccess: false, where: { _status: { equals: 'published' } } }),
    payload.count({ collection: 'developers' }),
    payload.count({ collection: 'areas' }),
    payload.find({ collection: 'properties', overrideAccess: false, limit: 4, depth: 1, sort: ['-featured', '-createdAt'], locale: lang }),
    payload.find({ collection: 'developers', limit: 40, depth: 1, sort: 'name', locale: lang }),
    companyBrokers(lang),
  ])
  const team = people.filter((m) => m.photo) // the home page shows faces only
  // featured projects first, then the newest ones fill the rest of the row
  let projects = featured.docs
  if (projects.length < 8) {
    const ids = projects.map((p) => p.id)
    const latest = await payload.find({ collection: 'projects', overrideAccess: false, where: ids.length ? { id: { not_in: ids } } : undefined, limit: 8 - projects.length, depth: 1, sort: '-createdAt', locale: lang })
    projects = [...projects, ...latest.docs]
  }
  const heroVideo = typeof s.heroVideo === 'object' && s.heroVideo?.url ? s.heroVideo.url : null
  const heroImage = mediaUrl(s.heroImage, 'hero') || (typeof s.heroImage === 'object' ? s.heroImage?.url : '') || ''

  return (
    <Shell transparent lang={lang}>
      <section className={`hero${heroVideo || heroImage ? ' photo' : ''}`}>
        {heroVideo ? (
          <video className="hero-video" src={heroVideo} poster={heroImage || undefined} autoPlay muted loop playsInline />
        ) : heroImage ? (
          <div className="hero-photo"><EagerImg src={heroImage} alt={h.heroAlt} /></div>
        ) : (
          <div className="hero-skyline"><Skyline /></div>
        )}
        <div className="hero-glow" />
        <div className="hero-shade" />
        <div className="container hero-content lux">
          <div className="lux-top">
            <h1 className="lux-title reveal d1">
              <span className="l1">{s.heroTitle || h.heroTitle}</span>
              <span className="l2">{s.heroHighlight || h.heroHi}</span>
              
            </h1>
          </div>
          <SearchBar areas={areas.docs.map((a) => ({ slug: a.slug || '', name: a.name }))} />
          <div className="lux-bottom reveal d4">
            <Link href={L('/contact')} className="lux-cta">{t(lang).nav.book}</Link>
          </div>
        </div>
      </section>
      {devs.docs.length > 0 && (() => {
        // developer logos on a slow endless strip (the list twice, so the loop has no seam)
        const list = devs.docs.map((d) => ({ id: d.id, name: String(d.name || ''), slug: d.slug as string | undefined, logo: mediaUrl(d.logo as never, 'thumb') || (typeof d.logo === 'object' && d.logo ? (d.logo as { url?: string }).url : '') || '' }))
        const loop = list.length < 8 ? [...list, ...list, ...list] : list
        return (
          <div className="dev-strip-wrap">
          <section className="dev-strip" aria-label={lang === 'en' ? 'Developers' : 'المطوّرون'}>
            <div className="dev-strip-track" style={{ '--dev-dur': `${Math.max(30, loop.length * 4)}s` } as React.CSSProperties}>
              {[0, 1].map((k) => (
                <div className="dev-strip-set" key={k} aria-hidden={k === 1 ? true : undefined}>
                  {loop.map((d, i) => (
                    <Link key={`${k}-${i}-${d.id}`} href={L(d.slug ? `/developers/${d.slug}` : '/developers')} className="dev-strip-item" tabIndex={k === 1 ? -1 : undefined} title={d.name}>
                      {d.logo ? <img src={d.logo} alt={d.name} loading="lazy" /> : <span>{d.name}</span>}
                    </Link>
                  ))}
                </div>
              ))}
            </div>
          </section>
          </div>
        )
      })()}

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div><div className="kicker">Featured Projects</div><h2 className="h2">{h.featured}</h2><p className="section-sub">{h.featuredSub}</p></div>
            <Link href={L('/projects')} className="more">{h.allProjects}</Link>
          </div>
          {projects.length ? (
            <div className="grid feat-grid">{projects.map((p) => <ProjectCard key={p.id} variant="overlay" p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
          ) : (
            <div className="empty">{h.empty}</div>
          )}
        </div>
      </section>

      {units.docs.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="section-head">
              <div><h2 className="h2">{t(lang).prop.latest}</h2><p className="section-sub">{h.unitsSub}</p></div>
              <Link href={L('/properties')} className="more">{t(lang).prop.allUnits}</Link>
            </div>
            <div className="grid grid-4">{units.docs.map((p) => <PropertyCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} lang={lang} />)}</div>
          </div>
        </section>
      )}

      {areas.docs.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="section-head">
              <div><div className="kicker">Explore by Area</div><h2 className="h2">{h.byArea}</h2><p className="section-sub">{h.byAreaSub}</p></div>
              <Link href={L('/areas')} className="more">{h.allAreas}</Link>
            </div>
            <div className="areas">
              {areas.docs.map((a) => (
                <Link key={a.id} href={L(`/areas/${a.slug}`)} className="area">
                  {mediaUrl(a.image, 'card') && <img src={mediaUrl(a.image, 'card')} alt={a.name} loading="lazy" />}
                  <div><b>{a.name}</b>{h.discover}</div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section why glass-why" style={heroImage ? ({ '--why-img': `url(${heroImage})` } as React.CSSProperties) : undefined}>
        <div className="container why-in">
          <div className="why-head">
            <h2 className="h2">{h.whyTitle}</h2>
            <p className="why-tag">{h.whyTag}</p>
            {lang === 'en' ? (
              <p className="why-lead">
                Whether you want a <b>home</b> that fits your life, a <b>property to invest in</b>, or to <b>sell or rent</b> the right way, we are with you at every step. We bring <b>real market knowledge</b> and <b>personal follow-up</b>, so you can decide <b>with confidence</b>.
              </p>
            ) : (
              <p className="why-lead">
                سواء كنت تبحث عن <b>منــزل</b> يناسب حياتك أو <b>عقــار للاستثمــار</b>، أو تريد <b>البيــع والتأجيــر</b> بأفضل طريقة، نرافقك في كل خطوة <b>بفهم الســوق</b> <b>والمتابعــة الشخصيــة</b> لتتخذ قرارك <b>بثقــة</b>.
              </p>
            )}
            {s.reraNumber && <div className="btn btn-gold" style={{ marginTop: 24 }}>{h.rera} <span className="ltr">{s.reraNumber}</span></div>}
          </div>
          <div className="why-items why-4">
            {h.why.map(([title, text], i) => (
              <div key={i} className="why-item"><span className="why-n">0{i + 1}</span><b>{title}</b><p>{text}</p></div>
            ))}
          </div>
        </div>
      </section>

      {team.length > 0 && (
        <section className="section crew">
          <div className="container crew-in">
            <div className="crew-text">
              <h2>{t(lang).about.teamMeet}</h2>
              <p>{t(lang).about.teamLead}</p>
              <Link className="crew-btn" href={L('/about#team')}>{t(lang).about.teamAll}</Link>
            </div>
            <TeamReel people={team.map((m) => ({ id: m.id, name: m.name, role: m.role || '', img: portrait(m.photo) }))} href={L('/about#team')} rtl={lang !== 'en'} label={t(lang).about.team} />
          </div>
        </section>
      )}

      {onlyTranslated(lang, posts.docs).length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div><div className="kicker">Insights & News</div><h2 className="h2">{h.fromBlog}</h2><p className="section-sub">{h.fromBlogSub}</p></div>
              <Link href={L('/blog')} className="more">{h.allPosts}</Link>
            </div>
            <div className="posts home-posts">{onlyTranslated(lang, posts.docs).slice(0, 4).map((p) => <PostCard key={p.id} post={p} lang={lang} />)}</div>
          </div>
        </section>
      )}

      <section className="glass-lead" style={{ backgroundImage: `url(${heroImage || (projects[0] ? mediaUrl(projects[0].heroImage, 'hero') : '')})` }}>
        <div className="container">
          <div className="glass-in">
            <div className="l">
              <div className="kicker">Private Consultation</div>
              <h2 className="h2" style={{ marginBottom: 10 }}>{h.leadTitle}</h2>
              <p className="lead-sub">{h.leadSub}</p>
              <LeadForm variant="recommendations" />
              <p className="form-note">{h.leadNote}</p>
            </div>
            <div className="glass-map"><iframe title={t(lang).contact.map} loading="lazy" referrerPolicy="no-referrer-when-downgrade" src={`https://www.google.com/maps?q=Business+Bay+Dubai&hl=${lang}&output=embed`} /></div>
          </div>
        </div>
      </section>
    </Shell>
  )
}
