import React from 'react'
import type { Payload } from 'payload'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPen, faEye, faPlus, faMagnifyingGlass, faArrowLeft } from '@fortawesome/free-solid-svg-icons'
import '@fortawesome/fontawesome-svg-core/styles.css'

type Any = Record<string, any>

const statusLabel: Record<string, string> = { offplan: 'على الخارطة', ready: 'جاهز', rent: 'للإيجار' }
const sourceLabel: Record<string, string> = {
  website: 'فورم الموقع', viewing: 'طلب معاينة', brochure: 'بروشور', recommendations: 'ترشيحات', whatsapp: 'واتساب', instagram: 'إنستجرام',
}
const leadStatusLabel: Record<string, string> = {
  new: 'جديد', contacted: 'اتواصلنا', viewing: 'معاينة', negotiation: 'تفاوض', won: 'اتقفل', lost: 'مش مهتم',
}

const fmtDate = (d?: string) =>
  d ? new Intl.DateTimeFormat('ar-EG', { day: 'numeric', month: 'short', timeZone: 'Asia/Dubai' }).format(new Date(d)) : '—'

const name = (v: any) => (v && typeof v === 'object' ? v.name || v.title || '' : '')

function startOfDubaiDay() {
  const now = new Date()
  const dubai = new Date(now.getTime() + 4 * 3600e3)
  dubai.setUTCHours(0, 0, 0, 0)
  return new Date(dubai.getTime() - 4 * 3600e3).toISOString()
}

export async function Dashboard({ payload, user }: { payload: Payload; user?: Any }) {
  const opts = { overrideAccess: true, locale: 'ar' as const }
  const [published, drafts, today, projects, leads, allLeads, newLeads] = await Promise.all([
    payload.count({ collection: 'projects', where: { _status: { equals: 'published' } }, ...opts }),
    payload.count({ collection: 'projects', where: { _status: { equals: 'draft' } }, ...opts }),
    payload.count({ collection: 'leads', where: { createdAt: { greater_than_equal: startOfDubaiDay() } }, ...opts }),
    payload.find({ collection: 'projects', draft: true, depth: 1, limit: 8, sort: '-updatedAt', ...opts }),
    payload.find({ collection: 'leads', depth: 1, limit: 6, sort: '-createdAt', ...opts }),
    payload.find({ collection: 'leads', depth: 0, limit: 2000, pagination: false, select: { project: true }, ...opts }),
    payload.count({ collection: 'leads', where: { leadStatus: { equals: 'new' } }, ...opts }),
  ])
  const totalProjects = published.totalDocs + drafts.totalDocs

  const leadsPerProject = new Map<string | number, number>()
  for (const l of allLeads.docs as Any[]) {
    if (l.project != null) leadsPerProject.set(l.project, (leadsPerProject.get(l.project) || 0) + 1)
  }

  const hi = user?.name || user?.email?.split('@')[0] || ''

  return (
    <div className="ys-dash">
      <header className="ys-dash-head">
        <div>
          <p className="ys-kicker">لوحة التحكم</p>
          <h1>أهلاً{hi ? ` ${hi}` : ''} 👋</h1>
        </div>
        <div className="ys-dash-actions">
          <form action="/admin/collections/projects" className="ys-search">
            <FontAwesomeIcon icon={faMagnifyingGlass} />
            <input name="search" placeholder="دوّر على مشروع..." aria-label="بحث في المشاريع" />
          </form>
          <a className="ys-btn ys-btn-dark" href="/admin/collections/projects/create">
            <FontAwesomeIcon icon={faPlus} /> مشروع جديد
          </a>
        </div>
      </header>

      <nav className="ys-quick" aria-label="اختصارات">
        <a className="on" href="/admin">الرئيسية</a>
        <a href="/admin/collections/projects">المشاريع</a>
        <a href="/admin/collections/leads">الليدز</a>
        <a href="/admin/collections/posts">المقالات</a>
        <a href="/admin/collections/areas">المناطق</a>
        <a href="/admin/collections/developers">المطوّرين</a>
        <a href="/admin/globals/site-settings">إعدادات الموقع</a>
      </nav>

      <div className="ys-top">
        <section className="ys-panel ys-stats">
          <Stat label="مشاريع منشورة" value={published.totalDocs} total={totalProjects} href="/admin/collections/projects?where[_status][equals]=published" />
          <Stat label="مسودات" value={drafts.totalDocs} total={totalProjects} href="/admin/collections/projects?where[_status][equals]=draft" />
          <Stat label="ليدز النهارده" value={today.totalDocs} total={Math.max(newLeads.totalDocs, today.totalDocs)} href="/admin/collections/leads" />
          <Stat label="زيارات الأسبوع" value="—" note="هتظهر بعد ربط أناليتكس" />
        </section>
        <section className="ys-panel ys-hot">
          <p className="ys-stat-label">ليدز جديدة مستنية رد</p>
          <p className="ys-hot-val">{newLeads.totalDocs}</p>
          <div className="ys-hot-chips">
            <span className="ys-chip on">جديد {newLeads.totalDocs}</span>
            <span className="ys-chip">الإجمالي {allLeads.docs.length}</span>
          </div>
          <a className="ys-btn ys-btn-yellow" href="/admin/collections/leads?where[leadStatus][equals]=new">افتح الليدز <FontAwesomeIcon icon={faArrowLeft} /></a>
        </section>
      </div>

      <section className="ys-card ys-light">
        <div className="ys-card-head">
          <h2>كل المشاريع</h2>
          <a href="/admin/collections/projects" className="ys-more">عرض الكل <FontAwesomeIcon icon={faArrowLeft} /></a>
        </div>
        <div className="ys-table-wrap">
          <table className="ys-table">
            <thead>
              <tr><th>المشروع</th><th>المنطقة</th><th>النوع</th><th>الحالة</th><th>الليدز</th><th>آخر تعديل</th><th aria-label="إجراءات" /></tr>
            </thead>
            <tbody>
              {(projects.docs as Any[]).map((p) => {
                const thumb = p.heroImage?.sizes?.thumb?.url || p.heroImage?.url
                const st = p._status === 'published' ? ['pub', 'منشور'] : ['draft', 'مسودة']
                return (
                  <tr key={p.id}>
                    <td>
                      <a className="ys-proj" href={`/admin/collections/projects/${p.id}`}>
                        {thumb ? <img src={thumb} alt="" /> : <span className="ys-noimg" />}
                        <span><b>{p.title || 'بدون اسم'}</b><small>{name(p.developer)}</small></span>
                      </a>
                    </td>
                    <td>{name(p.area) || '—'}</td>
                    <td>{statusLabel[p.status] || '—'}</td>
                    <td><span className={`ys-pill ${st[0]}`}>{st[1]}</span></td>
                    <td className="ys-num">{leadsPerProject.get(p.id) || 0}</td>
                    <td className="ys-muted">{fmtDate(p.updatedAt)}</td>
                    <td className="ys-row-actions">
                      <a href={`/admin/collections/projects/${p.id}`} title="تعديل" aria-label="تعديل"><FontAwesomeIcon icon={faPen} /></a>
                      {p.slug && p._status === 'published' && (
                        <a href={`/projects/${p.slug}`} target="_blank" rel="noreferrer" title="عرض في الموقع" aria-label="عرض في الموقع"><FontAwesomeIcon icon={faEye} /></a>
                      )}
                    </td>
                  </tr>
                )
              })}
              {projects.docs.length === 0 && <tr><td colSpan={7} className="ys-empty">لسه مفيش مشاريع</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="ys-card ys-panel">
        <div className="ys-card-head">
          <h2>آخر الليدز</h2>
          <a href="/admin/collections/leads" className="ys-more">عرض الكل <FontAwesomeIcon icon={faArrowLeft} /></a>
        </div>
        <div className="ys-table-wrap">
          <table className="ys-table">
            <thead><tr><th>العميل</th><th>المشروع</th><th>المصدر</th><th>الحالة</th><th>التاريخ</th></tr></thead>
            <tbody>
              {(leads.docs as Any[]).map((l) => (
                <tr key={l.id}>
                  <td><a className="ys-lead" href={`/admin/collections/leads/${l.id}`}><b>{l.name}</b><small dir="ltr">{l.phone}</small></a></td>
                  <td>{name(l.project) || '—'}</td>
                  <td><span className="ys-pill line">{sourceLabel[l.source] || l.source || '—'}</span></td>
                  <td><span className={`ys-pill lead-${l.leadStatus || 'new'}`}>{leadStatusLabel[l.leadStatus] || 'جديد'}</span></td>
                  <td className="ys-muted">{fmtDate(l.createdAt)}</td>
                </tr>
              ))}
              {leads.docs.length === 0 && <tr><td colSpan={5} className="ys-empty">لسه مفيش ليدز. أول ما حد يملا فورم في الموقع هيظهر هنا.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}

function Stat({ label, value, href, note, total }: { label: string; value: number | string; href?: string; note?: string; total?: number }) {
  const pct = typeof value === 'number' && total ? Math.round((value / total) * 100) : 0
  const body = (
    <>
      <span className="ys-stat-label">{label}</span>
      <span className="ys-stat-val">{value}</span>
      {note ? <span className="ys-stat-note">{note}</span> : <span className="ys-bar"><i style={{ width: `${pct}%` }} /></span>}
    </>
  )
  return href ? <a className="ys-stat" href={href}>{body}</a> : <div className="ys-stat">{body}</div>
}
