import type { Metadata } from 'next'
import Link from 'next/link'
import type { Where } from 'payload'
import { getPayloadClient, getSettings } from '@/lib/payload'
import { Shell } from '@/components/site/Shell'
import { ProjectCard } from '@/components/site/ProjectCard'
import { featureOptions, propertyTypeOptions } from '@/collections/Projects'

export const metadata: Metadata = {
  title: 'المشاريع العقارية في دبي والإمارات',
  description: 'ابحث في جميع المشاريع المتاحة: شقق وفلل وتاون هاوس على الخارطة وجاهزة للسكن، مع الأسعار وخطط السداد الرسمية.',
  alternates: { canonical: '/projects' },
}

type SP = Promise<Record<string, string | undefined>>
const PER = 12

export default async function ProjectsPage({ searchParams }: { searchParams: SP }) {
  const sp = await searchParams
  const payload = await getPayloadClient()
  const s = await getSettings()

  const and: Where[] = []
  if (sp.q) {
    const q = sp.q.trim()
    and.push({ or: [{ title: { like: q } }, { summary: { like: q } }, { 'area.name': { like: q } }, { 'developer.name': { like: q } }] })
  }
  if (sp.status) and.push({ status: { equals: sp.status } })
  if (sp.type) and.push({ propertyTypes: { in: [sp.type] } })
  if (sp.feature) and.push({ features: { in: [sp.feature] } })
  if (sp.area) and.push({ 'area.slug': { equals: sp.area } })
  if (sp.developer) and.push({ 'developer.slug': { equals: sp.developer } })
  if (sp.max) and.push({ startingPrice: { less_than_equal: Number(sp.max) } })
  if (sp.min) and.push({ startingPrice: { greater_than_equal: Number(sp.min) } })
  if (sp.beds) {
    const b = Number(sp.beds)
    and.push(b >= 5 ? { bedroomsMax: { greater_than_equal: 5 } } : { and: [{ bedroomsMin: { less_than_equal: b } }, { bedroomsMax: { greater_than_equal: b } }] })
  }
  const sort = sp.sort === 'price-asc' ? 'startingPrice' : sp.sort === 'price-desc' ? '-startingPrice' : ['-featured', 'sortOrder', '-createdAt']
  const page = Math.max(1, Number(sp.page) || 1)

  const [res, areas, devs] = await Promise.all([
    payload.find({ collection: 'projects', overrideAccess: false, where: and.length ? { and } : undefined, sort, limit: PER, page, depth: 1, locale: 'ar' }),
    payload.find({ collection: 'areas', limit: 100, sort: 'name', locale: 'ar', depth: 0 }),
    payload.find({ collection: 'developers', limit: 100, sort: 'name', locale: 'ar', depth: 0 }),
  ])

  const qs = (extra: Record<string, string>) => {
    const p = new URLSearchParams(Object.entries({ ...sp, ...extra }).filter(([, v]) => v) as [string, string][])
    return `/projects?${p}`
  }

  return (
    <Shell>
      <div className="page-head">
        <div className="container">
          <div className="kicker" style={{ color: 'var(--gold)' }}>Properties</div>
          <h1>المشاريع العقارية</h1>
          <p>{res.totalDocs} مشروع مطابق لبحثك</p>
        </div>
      </div>
      <div className="container listing">
        <div className="filters-wrap">
        <input type="checkbox" id="ft" className="ft-toggle" hidden />
        <label htmlFor="ft" className="ft-btn">⚲ تصفية النتائج</label>
        <form className="filters" action="/projects" method="get">
          <h3>تصفية النتائج</h3>
          <div className="field"><label htmlFor="fq">بحث</label><input id="fq" name="q" defaultValue={sp.q} placeholder="مشروع، منطقة، مطوّر" /></div>
          <div className="field"><label htmlFor="fs">الحالة</label>
            <select id="fs" name="status" defaultValue={sp.status || ''}>
              <option value="">الكل</option><option value="offplan">على الخارطة</option><option value="ready">جاهز للسكن</option><option value="rent">للإيجار</option>
            </select>
          </div>
          <div className="field"><label htmlFor="ft">نوع العقار</label>
            <select id="ft" name="type" defaultValue={sp.type || ''}>
              <option value="">الكل</option>
              {propertyTypeOptions.map((o) => <option key={o.value} value={o.value}>{o.label.ar}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="fa">المنطقة</label>
            <select id="fa" name="area" defaultValue={sp.area || ''}>
              <option value="">جميع المناطق</option>
              {areas.docs.map((a) => <option key={a.id} value={a.slug || ''}>{a.name}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="fd">المطوّر</label>
            <select id="fd" name="developer" defaultValue={sp.developer || ''}>
              <option value="">جميع المطوّرين</option>
              {devs.docs.map((d) => <option key={d.id} value={d.slug || ''}>{d.name}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="fb">غرف النوم</label>
            <select id="fb" name="beds" defaultValue={sp.beds || ''}>
              <option value="">أي عدد</option><option value="0">استوديو</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option><option value="5">+5</option>
            </select>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <div className="field"><label htmlFor="fmin">من (درهم)</label><input id="fmin" name="min" type="number" defaultValue={sp.min} /></div>
            <div className="field"><label htmlFor="fmax">إلى (درهم)</label><input id="fmax" name="max" type="number" defaultValue={sp.max} /></div>
          </div>
          <div className="check-list">
            {featureOptions.map((o) => (
              <label key={o.value}><input type="radio" name="feature" value={o.value} defaultChecked={sp.feature === o.value} /><span className="chip">{o.label.ar}</span></label>
            ))}
          </div>
          <button className="btn btn-dark btn-block">عرض النتائج</button>
          <Link href="/projects" className="muted" style={{ textAlign: 'center', fontSize: 14 }}>مسح الفلاتر</Link>
        </form>
        </div>
        <div>
          <div className="list-top">
            <span className="muted">عرض {res.docs.length} من {res.totalDocs}</span>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <Link className={`chip${!sp.sort ? ' on' : ''}`} href={qs({ sort: '', page: '' })}>الأحدث</Link>
              <Link className={`chip${sp.sort === 'price-asc' ? ' on' : ''}`} href={qs({ sort: 'price-asc', page: '' })}>السعر: الأقل</Link>
              <Link className={`chip${sp.sort === 'price-desc' ? ' on' : ''}`} href={qs({ sort: 'price-desc', page: '' })}>السعر: الأعلى</Link>
            </div>
          </div>
          {res.docs.length ? (
            <div className="grid">{res.docs.map((p) => <ProjectCard key={p.id} p={p} whatsapp={s.whatsapp} phone={s.phone} />)}</div>
          ) : (
            <div className="empty">
              <p style={{ fontSize: 18, color: '#111', marginBottom: 6 }}>لا توجد نتائج مطابقة</p>
              <p>جرّب تعديل الفلاتر، أو تواصل معنا وسنبحث لك عن الخيار المناسب.</p>
            </div>
          )}
          {res.totalPages > 1 && (
            <nav className="pager" aria-label="الصفحات">
              {Array.from({ length: res.totalPages }, (_, i) => i + 1).map((n) => (
                <Link key={n} href={qs({ page: String(n) })} className={n === page ? 'on' : ''}>{n}</Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </Shell>
  )
}
