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
          <div className="hero-photo"><img src={heroImage} alt="أفق دبي وبرج خليفة وقت الغروب" fetchPriority="high" /></div>
        ) : (
          <div className="hero-skyline"><Skyline /></div>
        )}
        <div className="hero-glow" />
        <div className="hero-shade" />
        <div className="container hero-content lux">
          <div className="lux-top">
            <h1 className="lux-title reveal d1">
              <span className="l1">{s.heroTitle || 'استثمارك في الإمارات'}</span>
              <span className="l2">{s.heroHighlight || 'يبدأ من هنا'}</span>
              
            </h1>
          </div>
          <SearchBar areas={areas.docs.map((a) => ({ slug: a.slug || '', name: a.name }))} />
          <div className="lux-bottom reveal d4">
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
            <div className="grid">{projects.map((p) => <ProjectCard key={p.id} variant="overlay" p={p} whatsapp={s.whatsapp} phone={s.phone} />)}</div>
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

      <section className="section why glass-why" style={heroImage ? ({ '--why-img': `url(${heroImage})` } as React.CSSProperties) : undefined}>
        <div className="container why-in">
          <div className="why-head">
            <h2 className="h2">لماذا يلوستون العقارية؟</h2>
            <p className="why-tag">عقارك يستحق قرارًا مدروسًا، وشريكًا يعرف سوق الإمارات</p>
            <p className="why-lead">
              سواء كنت تبحث عن منزل يناسب أسلوب حياتك، أو ترغب في شراء عقار للاستثمار، أو تسعى لبيع عقارك أو تأجيره بأفضل طريقة ممكنة، نرافقك في كل خطوة. نجمع بين فهم السوق العقاري في الإمارات، والاهتمام باحتياجاتك، والمتابعة الشخصية، لنساعدك على اتخاذ القرار المناسب بثقة.
            </p>
            {s.reraNumber && <div className="btn btn-gold" style={{ marginTop: 24 }}>رقم الترخيص RERA: <span className="ltr">{s.reraNumber}</span></div>}
          </div>
          <div className="why-items why-4">
            <div className="why-item"><span className="why-n">01</span><b>فهم حقيقي للسوق</b><p>نساعدك على فهم المناطق والأسعار والفرص العقارية في الإمارات العربية المتحدة، ونقدّم لك معلومات واضحة تساعدك على المقارنة واتخاذ قرار مدروس.</p></div>
            <div className="why-item"><span className="why-n">02</span><b>حلول عقارية متكاملة</b><p>من شراء العقارات وبيعها إلى التأجير وإدارة الأملاك، نوفّر لك خدمات عقارية تغطي احتياجاتك في مكان واحد.</p></div>
            <div className="why-item"><span className="why-n">03</span><b>اهتمام بأهدافك</b><p>لا نقدّم لك مجرد قائمة عقارات، بل نفهم ميزانيتك واحتياجاتك وهدفك، ثم نساعدك في الوصول إلى الخيارات الأقرب لما تبحث عنه.</p></div>
            <div className="why-item"><span className="why-n">04</span><b>متابعة من البداية للنهاية</b><p>نتابع معك مراحل البحث والمعاينة والتفاوض وإتمام الإجراءات، لتكون على اطلاع بكل خطوة حتى اكتمال معاملتك العقارية.</p></div>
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

      <section className="glass-lead" style={{ backgroundImage: `url(${heroImage || (projects[0] ? mediaUrl(projects[0].heroImage, 'hero') : '')})` }}>
        <div className="container">
          <div className="glass-in">
            <div className="l">
              <div className="kicker">Private Consultation</div>
              <h2 className="h2" style={{ marginBottom: 10 }}>لم تجد ما تبحث عنه؟</h2>
              <p className="lead-sub">أخبرنا بميزانيتك والمنطقة المفضلة، وسنرسل لك أنسب ثلاثة خيارات عبر واتساب.</p>
              <LeadForm variant="recommendations" />
              <p className="form-note">بياناتك تُستخدم فقط للتواصل معك بخصوص طلبك.</p>
            </div>
          </div>
        </div>
      </section>
    </Shell>
  )
}
