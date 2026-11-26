import Link from 'next/link'
import { getPayloadClient, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { Skyline } from '@/components/site/Skyline'
import { SearchBar } from '@/components/site/SearchBar'
import { ProjectCard } from '@/components/site/ProjectCard'
import { PostCard } from '@/components/site/PostCard'
import { LeadForm } from '@/components/site/LeadForm'
import { mediaUrl } from '@/lib/format'

export const revalidate = 60

export default async function Home() {
  const payload = await getPayloadClient()
  const s = await getSettings()
  const [featured, areas, posts, projCount, devCount, areaCount] = await Promise.all([
    payload.find({ collection: 'projects', overrideAccess: false, where: { featured: { equals: true } }, limit: 8, depth: 1, sort: ['sortOrder', '-createdAt'], locale: 'ar' }),
    payload.find({ collection: 'areas', limit: 5, depth: 1, sort: '-featured', locale: 'ar' }),
    payload.find({ collection: 'posts', overrideAccess: false, limit: 3, depth: 1, sort: '-publishedAt', locale: 'ar' }),
    payload.count({ collection: 'projects', overrideAccess: false, where: { _status: { equals: 'published' } } }),
    payload.count({ collection: 'developers' }),
    payload.count({ collection: 'areas' }),
  ])
  let projects = featured.docs
  if (projects.length < 4) {
    const latest = await payload.find({ collection: 'projects', overrideAccess: false, limit: 8, depth: 1, sort: '-createdAt', locale: 'ar' })
    projects = latest.docs
  }
  const heroVideo = typeof s.heroVideo === 'object' && s.heroVideo?.url ? s.heroVideo.url : null
  const heroImage = mediaUrl(s.heroImage, 'hero') || (typeof s.heroImage === 'object' ? s.heroImage?.url : '') || ''

  return (
    <Shell transparent>
      <section className={`hero${heroVideo || heroImage ? ' photo' : ''}`}>
        {heroVideo ? (
          <video className="hero-video" src={heroVideo} poster={heroImage || undefined} autoPlay muted loop playsInline />
        ) : heroImage ? (
          <div className="hero-photo"><img src={heroImage} alt="منظر جوي لمشاريع سكنية في دبي" fetchPriority="high" /></div>
        ) : (
          <div className="hero-skyline"><Skyline /></div>
        )}
        <div className="hero-glow" />
        <div className="hero-shade" />
        <div className="container hero-content lux">
          <div className="lux-top">
            <h1 className="lux-title reveal d1">
              <span className="l1">{s.heroTitle || 'عقارك في الإمارات'}</span>
              <span className="l2">{s.heroHighlight || 'يبدأ من هنا'}</span>
              <span className="acc" lang="en" dir="ltr"><small>with</small> full-service support</span>
            </h1>
            <p className="lux-note reveal d2">{s.heroSubtitle || 'نختار لك العقار المناسب، ونتابع معك من أول معاينة لحد الاستلام.'}</p>
          </div>
          <SearchBar areas={areas.docs.map((a) => ({ slug: a.slug || '', name: a.name }))} />
          <div className="lux-bottom reveal d4">
            <div className="lux-stats">
              {projCount.totalDocs >= 10 && <div><b>{projCount.totalDocs}</b><span>مشروع<br />متاح</span></div>}
              <div><b>{areaCount.totalDocs}</b><span>مناطق<br />رئيسية</span></div>
              <div><b className="ltr">24/7</b><span>رد عبر<br />واتساب</span></div>
              <div><b className="ltr">100%</b><span>بيانات<br />رسمية</span></div>
            </div>
            <Link href="/contact" className="lux-cta">احجز استشارة</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div><div className="kicker">Featured Projects</div><h2 className="h2">مشاريع مختارة</h2></div>
            <Link href="/projects" className="more">جميع المشاريع ←</Link>
          </div>
          {projects.length ? (
            <div className="grid">{projects.map((p) => <ProjectCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} />)}</div>
          ) : (
            <div className="empty">لا توجد مشاريع منشورة بعد. أضف أول مشروع من لوحة التحكم.</div>
          )}
        </div>
      </section>

      {areas.docs.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container">
            <div className="section-head">
              <div><div className="kicker">Explore by Area</div><h2 className="h2">تصفّح حسب المنطقة</h2></div>
              <Link href="/areas" className="more">جميع المناطق ←</Link>
            </div>
            <div className="areas">
              {areas.docs.map((a) => (
                <Link key={a.id} href={`/areas/${a.slug}`} className="area">
                  {mediaUrl(a.image, 'card') && <img src={mediaUrl(a.image, 'card')} alt={a.name} loading="lazy" />}
                  <div><b>{a.name}</b>اكتشف المشاريع</div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section why">
        <div className="container why-in">
          <div>
            <div className="kicker" style={{ color: '#D4AF37' }}>Why Yellowstone</div>
            <h2 className="h2">لماذا يلوستون؟</h2>
            <p style={{ opacity: .72, marginTop: 14, lineHeight: 1.9 }}>
              نرافقك من أول استفسار حتى استلام المفتاح، بمعلومات دقيقة ونصيحة صادقة تناسب هدفك، سواء كان السكن أو الاستثمار.
            </p>
            {s.reraNumber && <div className="btn btn-gold" style={{ marginTop: 24 }}>رقم الترخيص RERA: <span className="ltr">{s.reraNumber}</span></div>}
          </div>
          <div className="why-items">
            <div className="why-item"><b>بيانات رسمية</b><p>الأسعار وخطط السداد مأخوذة مباشرة من المطوّر، دون مبالغة أو تضليل.</p></div>
            <div className="why-item"><b>استجابة سريعة</b><p>رد خلال دقائق عبر واتساب، ومعاينة في الموعد الذي يناسبك.</p></div>
            <div className="why-item"><b>خدمة متكاملة</b><p>من اختيار الوحدة والتفاوض إلى الاستلام والفحص وإدارة التأجير.</p></div>
          </div>
        </div>
      </section>

      {posts.docs.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-head">
              <div><div className="kicker">Insights & News</div><h2 className="h2">من المدونة</h2></div>
              <Link href="/blog" className="more">جميع المقالات ←</Link>
            </div>
            <div className="posts">{posts.docs.map((p) => <PostCard key={p.id} post={p} />)}</div>
          </div>
        </section>
      )}

      <section className="section" style={{ paddingTop: posts.docs.length ? 0 : undefined }}>
        <div className="container">
          <div className="lead-box">
            <div className="l">
              <div className="kicker">Private Consultation</div>
              <h2 className="h2" style={{ marginBottom: 10 }}>لم تجد ما تبحث عنه؟</h2>
              <p className="muted" style={{ marginBottom: 24 }}>أخبرنا بميزانيتك والمنطقة المفضلة، وسنرسل لك أنسب ثلاثة خيارات عبر واتساب.</p>
              <LeadForm variant="recommendations" />
              <p className="form-note">بياناتك تُستخدم فقط للتواصل معك بخصوص طلبك.</p>
            </div>
            <div className="r" style={{ backgroundImage: projects[0] ? `url(${mediaUrl(projects[0].heroImage, 'hero')})` : undefined, backgroundColor: '#1b1a18' }} />
          </div>
        </div>
      </section>
    </Shell>
  )
}
