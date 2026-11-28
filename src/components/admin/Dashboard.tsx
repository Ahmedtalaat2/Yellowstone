import React from 'react'
import type { Payload } from 'payload'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faPen, faEye, faPlus, faMagnifyingGlass, faArrowLeft, faPhone } from '@fortawesome/free-solid-svg-icons'
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons'
import { has, isAdmin } from '../../access'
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
  const opts = { overrideAccess: false, user, locale: 'ar' as const }
  const canProjects = has(user as any, 'projects')
  const canLeads = has(user as any, 'leads_all', 'leads_own')
  const ownOnly = canLeads && !has(user as any, 'leads_all')
  const zero = { totalDocs: 0 }
  const empty = { docs: [] as Any[], totalDocs: 0 }
  const [published, drafts, today, projects, leads, allLeads, newLeads] = await Promise.all([
    canProjects ? payload.count({ collection: 'projects', where: { _status: { equals: 'published' } }, ...opts }) : zero,
    canProjects ? payload.count({ collection: 'projects', where: { _status: { equals: 'draft' } }, ...opts }) : zero,
    canLeads ? payload.count({ collection: 'leads', where: { createdAt: { greater_than_equal: startOfDubaiDay() } }, ...opts }) : zero,
    canProjects ? payload.find({ collection: 'projects', draft: true, depth: 1, limit: 8, sort: '-updatedAt', ...opts }) : empty,
    canLeads ? payload.find({ collection: 'leads', depth: 1, limit: 8, sort: '-createdAt', ...opts }) : empty,
    canLeads ? payload.find({ collection: 'leads', depth: 0, limit: 2000, pagination: false, select: { project: true }, ...opts }) : empty,
    canLeads ? payload.count({ collection: 'leads', where: { leadStatus: { equals: 'new' } }, ...opts }) : zero,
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
          <form action={canProjects ? '/admin/collections/projects' : '/admin/collections/leads'} className="ys-search">
            <FontAwesomeIcon icon={faMagnifyingGlass} />
            <input name="search" placeholder={canProjects ? 'دوّر على مشروع...' : 'دوّر على عميل...'} aria-label="بحث" />
          </form>
          {canProjects && (
            <a className="ys-btn ys-btn-dark" href="/admin/collections/projects/create">
              <FontAwesomeIcon icon={faPlus} /> مشروع جديد
            </a>
          )}
        </div>
      </header>

      <nav className="ys-quick" aria-label="اختصارات">
        <a className="on" href="/admin">الرئيسية</a>
        {canProjects && <a href="/admin/collections/projects">المشاريع</a>}
        {canLeads && <a href="/admin/collections/leads">{ownOnly ? 'الليدز بتاعتي' : 'الليدز'}</a>}
        {has(user as any, 'posts') && <a href="/admin/collections/posts">المقالات</a>}
        {has(user as any, 'catalog') && <a href="/admin/collections/areas">المناطق</a>}
        {has(user as any, 'catalog') && <a href="/admin/collections/developers">المطوّرين</a>}
        {has(user as any, 'settings') && <a href="/admin/globals/site-settings">إعدادات الموقع</a>}
        {isAdmin(user as any) && <a href="/admin/collections/users">الموظفين</a>}
        <a href="/" target="_blank" rel="noreferrer">الموقع ↗</a>
      </nav>

      <div className={`ys-top${canLeads && canProjects ? '' : ' single'}`}>
        <section className="ys-panel ys-stats">
          {canProjects && <Stat label="مشاريع منشورة" value={published.totalDocs} total={totalProjects} href="/admin/collections/projects?where[_status][equals]=published" />}
          {canProjects && <Stat label="مسودات" value={drafts.totalDocs} total={totalProjects} href="/admin/collections/projects?where[_status][equals]=draft" />}
          {canLeads && <Stat label={ownOnly ? 'ليدزك النهارده' : 'ليدز النهارده'} value={today.totalDocs} total={Math.max(newLeads.totalDocs, today.totalDocs)} href="/admin/collections/leads" />}
          {canLeads && !canProjects && <Stat label={ownOnly ? 'كل ليدزك' : 'كل الليدز'} value={allLeads.docs.length} total={allLeads.docs.length} href="/admin/collections/leads" />}
          {isAdmin(user as any) && <Stat label="زيارات الأسبوع" value="—" note="هتظهر بعد ربط أناليتكس" />}
        </section>
        {canLeads && (
          <section className="ys-panel ys-hot">
            <p className="ys-stat-label">{ownOnly ? 'ليدز جديدة متسجلة باسمك' : 'ليدز جديدة مستنية رد'}</p>
            <p className="ys-hot-val">{newLeads.totalDocs}</p>
            <div className="ys-hot-chips">
              <span className="ys-chip on">جديد {newLeads.totalDocs}</span>
              <span className="ys-chip">الإجمالي {allLeads.docs.length}</span>
            </div>
            <a className="ys-btn ys-btn-yellow" href="/admin/collections/leads?where[leadStatus][equals]=new">افتح الليدز <FontAwesomeIcon icon={faArrowLeft} /></a>
          </section>
        )}
      </div>

      {canLeads && (
        <section className="ys-card ys-panel">
          <div className="ys-card-head">
            <h2>{ownOnly ? 'آخر الليدز بتاعتك' : 'آخر الليدز'}</h2>
            <a href="/admin/collections/leads" className="ys-more">عرض الكل <FontAwesomeIcon icon={faArrowLeft} /></a>
          </div>
          <div className="ys-table-wrap ys-desk">
            <table className="ys-table">
              <thead><tr><th>العميل</th><th>المشروع</th><th>المصدر</th><th>الحالة</th><th>التاريخ</th><th aria-label="تواصل" /></tr></thead>
              <tbody>
                {(leads.docs as Any[]).map((l) => (
                  <tr key={l.id}>
                    <td><a className="ys-lead" href={`/admin/collections/leads/${l.id}`}><b>{l.name}</b><small dir="ltr">{l.phone}</small></a></td>
                    <td>{name(l.project) || '—'}</td>
                    <td><span className="ys-pill line">{sourceLabel[l.source] || l.source || '—'}</span></td>
                    <td><span className={`ys-pill lead-${l.leadStatus || 'new'}`}>{leadStatusLabel[l.leadStatus] || 'جديد'}</span></td>
                    <td className="ys-muted">{fmtDate(l.createdAt)}</td>
                    <td className="ys-row-actions"><Contact phone={l.phone} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="ys-mlist ys-mob">
            {(leads.docs as Any[]).map((l) => (
              <li key={l.id} className="ys-mitem">
                <a className="ys-mmain" href={`/admin/collections/leads/${l.id}`}>
                  <span className="ys-mrow"><b>{l.name}</b><span className={`ys-pill lead-${l.leadStatus || 'new'}`}>{leadStatusLabel[l.leadStatus] || 'جديد'}</span></span>
                  <small>{name(l.project) || 'بدون مشروع'} · {sourceLabel[l.source] || '—'} · {fmtDate(l.createdAt)}</small>
                </a>
                <span className="ys-row-actions"><Contact phone={l.phone} /></span>
              </li>
            ))}
          </ul>
          {leads.docs.length === 0 && <p className="ys-empty">{ownOnly ? 'مفيش ليدز متسجلة باسمك لسه.' : 'لسه مفيش ليدز. أول ما حد يملا فورم في الموقع هيظهر هنا.'}</p>}
        </section>
      )}

      {canProjects && (
        <section className="ys-card ys-light">
          <div className="ys-card-head">
            <h2>كل المشاريع</h2>
            <a href="/admin/collections/projects" className="ys-more">عرض الكل <FontAwesomeIcon icon={faArrowLeft} /></a>
          </div>
          <div className="ys-table-wrap ys-desk">
            <table className="ys-table">
              <thead>
                <tr><th>المشروع</th><th>المنطقة</th><th>النوع</th><th>الحالة</th><th>الليدز</th><th>آخر تعديل</th><th aria-label="إجراءات" /></tr>
              </thead>
              <tbody>
                {(projects.docs as Any[]).map((p) => (
                  <tr key={p.id}>
                    <td>
                      <a className="ys-proj" href={`/admin/collections/projects/${p.id}`}>
                        <Thumb p={p} />
                        <span><b>{p.title || 'بدون اسم'}</b><small>{name(p.developer)}</small></span>
                      </a>
                    </td>
                    <td>{name(p.area) || '—'}</td>
                    <td>{statusLabel[p.status] || '—'}</td>
                    <td><StatusPill p={p} /></td>
                    <td className="ys-num">{leadsPerProject.get(p.id) || 0}</td>
                    <td className="ys-muted">{fmtDate(p.updatedAt)}</td>
                    <td className="ys-row-actions"><ProjActions p={p} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="ys-mlist ys-mob">
            {(projects.docs as Any[]).map((p) => (
              <li key={p.id} className="ys-mitem">
                <a className="ys-mmain ys-proj" href={`/admin/collections/projects/${p.id}`}>
                  <Thumb p={p} />
                  <span>
                    <b>{p.title || 'بدون اسم'}</b>
                    <small>{name(p.area) || '—'} · {leadsPerProject.get(p.id) || 0} ليدز</small>
                    <StatusPill p={p} />
                  </span>
                </a>
                <span className="ys-row-actions"><ProjActions p={p} /></span>
              </li>
            ))}
          </ul>
          {projects.docs.length === 0 && <p className="ys-empty">لسه مفيش مشاريع</p>}
        </section>
      )}

      {!canProjects && !canLeads && (
        <section className="ys-card ys-panel"><p className="ys-empty">اختار القسم اللي محتاجه من القائمة.</p></section>
      )}
    </div>
  )
}

function Thumb({ p }: { p: Any }) {
  const thumb = p.heroImage?.sizes?.thumb?.url || p.heroImage?.url
  return thumb ? <img src={thumb} alt="" /> : <span className="ys-noimg" />
}

function StatusPill({ p }: { p: Any }) {
  return p._status === 'published' ? <span className="ys-pill pub">منشور</span> : <span className="ys-pill draft">مسودة</span>
}

function ProjActions({ p }: { p: Any }) {
  return (
    <>
      <a href={`/admin/collections/projects/${p.id}`} title="تعديل" aria-label="تعديل"><FontAwesomeIcon icon={faPen} /></a>
      {p.slug && p._status === 'published' && (
        <a href={`/projects/${p.slug}`} target="_blank" rel="noreferrer" title="عرض في الموقع" aria-label="عرض في الموقع"><FontAwesomeIcon icon={faEye} /></a>
      )}
    </>
  )
}

function Contact({ phone }: { phone?: string }) {
  if (!phone) return null
  const digits = phone.replace(/[^\d+]/g, '')
  const wa = digits.replace(/^\+/, '').replace(/^00/, '')
  return (
    <>
      <a href={`tel:${digits}`} title="اتصال" aria-label="اتصال"><FontAwesomeIcon icon={faPhone} /></a>
      <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" title="واتساب" aria-label="واتساب" className="wa"><FontAwesomeIcon icon={faWhatsapp} /></a>
    </>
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
