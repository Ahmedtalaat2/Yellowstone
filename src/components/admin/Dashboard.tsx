import React from 'react'
import type { Payload } from 'payload'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faPen, faEye, faPlus, faMagnifyingGlass, faArrowLeft, faPhone, faUsers, faUserClock, faBuilding, faHouseChimney, faNewspaper, faInbox, faCircleInfo,
} from '@fortawesome/free-solid-svg-icons'
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons'
import { has, isAdmin } from '../../access'
import { BarList, Legend, VisitsChart } from './Charts'
import { dubaiDay, fmtNum, getRange, isDemo, loadViews, summarize } from './stats'
import '@fortawesome/fontawesome-svg-core/styles.css'
import { T, dateLoc, setLang } from './lang.server'

type Any = Record<string, any>

export const leadStatusLabel: Record<string, string> = {
  new: 'جديد', contacted: 'تم التواصل', interested: 'مهتم', viewing: 'معاينة', won: 'تم إغلاق الصفقة', lost: 'غير مهتم',
}
export const sourceLabel: Record<string, string> = {
  website: 'فورم الموقع', viewing: 'طلب معاينة', brochure: 'بروشور', recommendations: 'ترشيحات', whatsapp: 'واتساب', instagram: 'إنستجرام',
}
const serviceLabel: Record<string, string> = { buy: 'شراء', invest: 'استثمار', rent: 'إيجار', sell: 'بيع', manage: 'إدارة أملاك', advice: 'استشارة' }

const fmtDate = (d?: string) =>
  d ? new Intl.DateTimeFormat(dateLoc(), { day: 'numeric', month: 'short', timeZone: 'Asia/Dubai' }).format(new Date(d)) : '—'
const name = (v: any) => (v && typeof v === 'object' ? v.name || v.title || '' : '')

function startOfDubaiDay() {
  return new Date(new Date(dubaiDay() + 'T00:00:00Z').getTime() - 4 * 3600e3).toISOString()
}

export async function Dashboard({ payload, user, searchParams, i18n }: { payload: Payload; user?: Any; searchParams?: Record<string, string | string[] | undefined>; i18n?: { language?: string } }) {
  setLang(i18n?.language)
  const u = user as any
  const opts = { overrideAccess: false, user, locale: (i18n?.language === 'en' ? 'en' : 'ar') as 'ar' | 'en' }
  const canProjects = has(u, 'projects')
  const canPosts = has(u, 'posts')
  const canLeads = has(u, 'leads_all', 'leads_own')
  const ownOnly = canLeads && !has(u, 'leads_all')
  const admin = isAdmin(u)
  const zero = { totalDocs: 0 }
  const empty = { docs: [] as Any[], totalDocs: 0 }

  const range = getRange(searchParams || {}, '7')
  const [published, properties, posts, newLeads, todayLeads, projects, leads] = await Promise.all([
    canProjects ? payload.count({ collection: 'projects', where: { _status: { equals: 'published' } }, ...opts }) : zero,
    canProjects ? payload.count({ collection: 'properties', ...opts }) : zero,
    canPosts ? payload.count({ collection: 'posts', where: { _status: { equals: 'published' } }, ...opts }) : zero,
    canLeads ? payload.count({ collection: 'leads', where: { leadStatus: { equals: 'new' } }, ...opts }) : zero,
    canLeads ? payload.count({ collection: 'leads', where: { createdAt: { greater_than_equal: startOfDubaiDay() } }, ...opts }) : zero,
    canProjects ? payload.find({ collection: 'projects', draft: true, depth: 1, limit: 5, sort: '-createdAt', ...opts }) : empty,
    canLeads ? payload.find({ collection: 'leads', depth: 1, limit: 6, sort: '-createdAt', ...opts }) : empty,
  ])

  // visits (manager only)
  let stats: ReturnType<typeof summarize> | null = null
  let todayVisitors = 0
  let demo = false
  let topProjects: { label: string; value: number; href: string; key: number }[] = []
  if (admin) {
    const views = await loadViews(payload, range)
    stats = summarize(views, range)
    demo = isDemo(views)
    const t = dubaiDay()
    todayVisitors = new Set(views.filter((v) => v.day === t).map((v) => v.visitor)).size
    if (range.key !== 'today' && !range.days.includes(t)) todayVisitors = 0
    const ids = stats.projects.slice(0, 5).map((p) => p.id)
    if (ids.length) {
      const docs = await payload.find({ collection: 'projects', where: { id: { in: ids } }, depth: 0, limit: 5, select: { title: true }, ...opts, draft: true })
      const byId = new Map(docs.docs.map((d: Any) => [d.id, d.title]))
      topProjects = stats.projects.slice(0, 5).map((p) => ({ key: p.id, label: byId.get(p.id) || `#${p.id}`, value: p.value, href: `/admin/collections/projects/${p.id}` }))
    }
  }

  const hi = u?.name || u?.email?.split('@')[0] || ''
  const today = new Intl.DateTimeFormat(dateLoc(), { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Dubai' }).format(new Date())

  return (
    <div className="ys-dash">
      <header className="ys-dash-head">
        <div>
          <p className="ys-kicker">{today}</p>
          <h1>{T('أهلاً')}{hi ? ` ${hi}` : ''}</h1>
        </div>
        <div className="ys-dash-actions">
          <form action={canProjects ? '/admin/collections/projects' : '/admin/collections/leads'} className="ys-search">
            <FontAwesomeIcon icon={faMagnifyingGlass} />
            <input name="search" placeholder={canProjects ? T('ابحث عن مشروع...') : T('ابحث عن عميل...')} aria-label={T('بحث')} />
          </form>
          {canPosts && <a className="ys-btn ys-btn-line" href="/admin/collections/posts/create"><FontAwesomeIcon icon={faPlus} /> {T('مقال جديد')}</a>}
          {canProjects && <a className="ys-btn ys-btn-dark" href="/admin/collections/projects/create"><FontAwesomeIcon icon={faPlus} /> {T('مشروع جديد')}</a>}
        </div>
      </header>

      {demo && (
        <p className="ys-demo"><FontAwesomeIcon icon={faCircleInfo} /> {T('أرقام الزيارات الحالية بيانات تجريبية للعرض فقط. الأرقام الحقيقية بتتسجل تلقائياً من أول ما الموقع يشتغل.')}</p>
      )}

      <section className="ys-kpis" aria-label={T('أرقام سريعة')}>
        {admin && stats && <Kpi icon={faUsers} label={`${T('الزوار')} · ${range.label}`} value={fmtNum(stats.visitors)} sub={`${fmtNum(stats.views)} ${T('مشاهدة')}`} href="/admin/analytics" />}
        {admin && <Kpi icon={faUserClock} label={T('زوار اليوم')} value={fmtNum(todayVisitors)} href="/admin/analytics?range=today" />}
        {canProjects && <Kpi icon={faBuilding} label={T('مشاريع منشورة')} value={fmtNum(published.totalDocs)} href="/admin/collections/projects" />}
        {canProjects && <Kpi icon={faHouseChimney} label={T('الوحدات')} value={fmtNum(properties.totalDocs)} href="/admin/collections/properties" />}
        {canPosts && <Kpi icon={faNewspaper} label={T('مقالات منشورة')} value={fmtNum(posts.totalDocs)} href="/admin/collections/posts" />}
        {canLeads && <Kpi icon={faInbox} label={ownOnly ? T('طلباتك الجديدة') : T('طلبات جديدة')} value={fmtNum(newLeads.totalDocs)} sub={`${fmtNum(todayLeads.totalDocs)} ${T('النهارده')}`} href="/admin/collections/leads?where[leadStatus][equals]=new" strong />}
      </section>

      {admin && stats && (
        <div className="ys-grid-2">
          <section className="ys-card">
            <div className="ys-card-head">
              <h2>{T('الزيارات')}</h2>
              <nav className="ys-seg" aria-label={T('الفترة')}>
                {[['7', '7 أيام'], ['30', '30 يوم']].map(([k, l]) => <a key={k} href={`/admin?range=${k}`} className={range.key === k ? 'on' : ''}>{T(l)}</a>)}
              </nav>
            </div>
            <VisitsChart series={stats.series} />
            <Legend />
          </section>
          <section className="ys-card">
            <div className="ys-card-head"><h2>{T('مصادر الزيارات')}</h2><a href="/admin/analytics" className="ys-more">{T('التفاصيل')} <FontAwesomeIcon icon={faArrowLeft} /></a></div>
            <BarList items={stats.sources.slice(0, 6).map((s) => ({ key: s.key, label: s.label, value: s.value }))} />
          </section>
        </div>
      )}

      <div className={`ys-grid-2${canLeads && canProjects ? '' : ' one'}`}>
        {canLeads && (
          <section className="ys-card">
            <div className="ys-card-head">
              <h2>{ownOnly ? T('آخر طلباتك') : T('آخر طلبات العملاء')}</h2>
              <a href="/admin/collections/leads" className="ys-more">{T('الكل')} <FontAwesomeIcon icon={faArrowLeft} /></a>
            </div>
            <ul className="ys-list">
              {(leads.docs as Any[]).map((l) => (
                <li key={l.id} className="ys-item">
                  <a className="ys-item-main" href={`/admin/collections/leads/${l.id}`}>
                    <span className="ys-avatar" aria-hidden="true">{(l.name || '').replace(/\(.*?\)/g, '').trim().slice(0, 1) || '؟'}</span>
                    <span className="ys-item-txt">
                      <b>{l.name}</b>
                      <small>{[serviceLabel[l.service] && T(serviceLabel[l.service]), name(l.project) || name(l.property), sourceLabel[l.source] && T(sourceLabel[l.source]), fmtDate(l.createdAt)].filter(Boolean).join(' · ')}</small>
                    </span>
                  </a>
                  <span className={`ys-pill lead-${l.leadStatus || 'new'}`}>{T(leadStatusLabel[l.leadStatus] || 'جديد')}</span>
                  <span className="ys-row-actions"><Contact phone={l.phone} /></span>
                </li>
              ))}
            </ul>
            {leads.docs.length === 0 && <p className="ys-empty">{ownOnly ? T('لا توجد طلبات مسندة لك حتى الآن.') : T('لا توجد طلبات بعد. أول ما عميل يملأ نموذج في الموقع هيظهر هنا.')}</p>}
          </section>
        )}

        {canProjects && (
          <section className="ys-card">
            <div className="ys-card-head">
              <h2>{T('آخر المشاريع المضافة')}</h2>
              <a href="/admin/collections/projects" className="ys-more">{T('الكل')} <FontAwesomeIcon icon={faArrowLeft} /></a>
            </div>
            <ul className="ys-list">
              {(projects.docs as Any[]).map((p) => (
                <li key={p.id} className="ys-item">
                  <a className="ys-item-main" href={`/admin/collections/projects/${p.id}`}>
                    <Thumb p={p} />
                    <span className="ys-item-txt"><b>{p.title || T('بدون اسم')}</b><small>{[name(p.area), name(p.developer)].filter(Boolean).join(' · ') || '—'}</small></span>
                  </a>
                  <StatusPill p={p} />
                  <span className="ys-row-actions ys-hide-s"><ProjActions p={p} /></span>
                </li>
              ))}
            </ul>
            {projects.docs.length === 0 && <p className="ys-empty">{T('لا توجد مشاريع بعد. ابدأ بإضافة أول مشروع.')}</p>}
          </section>
        )}
      </div>

      {admin && stats && (
        <section className="ys-card">
          <div className="ys-card-head"><h2>{T('أكثر المشاريع مشاهدة')} · {range.label}</h2><a href="/admin/analytics" className="ys-more">{T('الإحصائيات')} <FontAwesomeIcon icon={faArrowLeft} /></a></div>
          <BarList items={topProjects} empty={T('لم يشاهد أحد صفحات المشاريع في هذه الفترة بعد.')} />
        </section>
      )}

      {!canProjects && !canLeads && !canPosts && (
        <section className="ys-card"><p className="ys-empty">{T('اختر القسم الذي تحتاجه من القائمة.')}</p></section>
      )}
    </div>
  )
}

function Kpi({ icon, label, value, sub, href, strong }: { icon: any; label: string; value: string; sub?: string; href?: string; strong?: boolean }) {
  const body = (
    <>
      <span className="ys-kpi-ic"><FontAwesomeIcon icon={icon} /></span>
      <span className="ys-kpi-l">{label}</span>
      <span className="ys-kpi-v">{value}</span>
      {sub && <span className="ys-kpi-s">{sub}</span>}
    </>
  )
  const cls = `ys-kpi${strong ? ' strong' : ''}`
  return href ? <a className={cls} href={href}>{body}</a> : <div className={cls}>{body}</div>
}

function Thumb({ p }: { p: Any }) {
  const thumb = p.heroImage?.sizes?.thumb?.url || p.heroImage?.url
  return thumb ? <img className="ys-thumb" src={thumb} alt="" /> : <span className="ys-thumb" />
}

export function StatusPill({ p }: { p: Any }) {
  return p._status === 'published' ? <span className="ys-pill pub">{T('منشور')}</span> : <span className="ys-pill draft">{T('مسودة')}</span>
}

function ProjActions({ p }: { p: Any }) {
  return (
    <>
      <a href={`/admin/collections/projects/${p.id}`} title={T('تعديل')} aria-label={T('تعديل')}><FontAwesomeIcon icon={faPen} /></a>
      {p.slug && p._status === 'published' && (
        <a href={`/projects/${p.slug}`} target="_blank" rel="noreferrer" title={T('عرض في الموقع')} aria-label={T('عرض في الموقع')}><FontAwesomeIcon icon={faEye} /></a>
      )}
    </>
  )
}

export function Contact({ phone }: { phone?: string }) {
  if (!phone) return null
  const digits = phone.replace(/[^\d+]/g, '')
  const wa = digits.replace(/^\+/, '').replace(/^00/, '')
  return (
    <>
      <a href={`tel:${digits}`} title={T('اتصال')} aria-label={T('اتصال')}><FontAwesomeIcon icon={faPhone} /></a>
      <a href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer" title={T('واتساب')} aria-label={T('واتساب')} className="wa"><FontAwesomeIcon icon={faWhatsapp} /></a>
    </>
  )
}
