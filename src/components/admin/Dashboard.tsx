import React from 'react'
import type { Payload } from 'payload'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import {
  faPen, faEye, faPlus, faMagnifyingGlass, faArrowLeft, faArrowUp, faBell, faPhone, faUsers, faUserClock, faBuilding, faHouseChimney, faNewspaper, faInbox, faCircleInfo,
} from '@fortawesome/free-solid-svg-icons'
import { faWhatsapp } from '@fortawesome/free-brands-svg-icons'
import { devOf, has, isAdmin, isDev } from '../../access'
import { BarList, Bars, Wave } from './Charts'
import { BellCloser } from './BellCloser'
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
  if (isDev(u)) return <DevHome payload={payload} user={u} locale={opts.locale} />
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

  // «محتاج مراجعة»: published items nobody updated for 30 days (Ahmed: data must stay true)
  const monthAgo = new Date(Date.now() - 30 * 864e5).toISOString()
  const staleWhere = { and: [{ _status: { equals: 'published' } }, { updatedAt: { less_than: monthAgo } }] } as any
  const [staleProjects, staleUnits] = canProjects
    ? await Promise.all([
        payload.find({ collection: 'projects', where: staleWhere, depth: 0, limit: 5, sort: 'updatedAt', select: { title: true, updatedAt: true }, ...opts }),
        payload.find({ collection: 'properties', where: staleWhere, depth: 0, limit: 5, sort: 'updatedAt', select: { title: true, updatedAt: true }, ...opts }),
      ])
    : [empty, empty]
  const stale: Any[] = [
    ...(staleProjects.docs as Any[]).map((d) => ({ ...d, href: `/admin/collections/projects/${d.id}`, kind: T('مشروع') })),
    ...(staleUnits.docs as Any[]).map((d) => ({ ...d, href: `/admin/collections/properties/${d.id}`, kind: T('وحدة') })),
  ].sort((a: Any, b: Any) => String(a.updatedAt).localeCompare(String(b.updatedAt)))
  const staleTotal = staleProjects.totalDocs + staleUnits.totalDocs
  const daysSince = (d: string) => Math.floor((Date.now() - new Date(d).getTime()) / 864e5)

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
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hour12: false, timeZone: 'Asia/Dubai' }).format(new Date()))
  const greet = hour < 12 ? T('صباح الخير') : T('مساء الخير')
  const series = stats?.series || []
  const last = series[series.length - 1]
  const prevViews = series.slice(0, -1).map((s) => s.views)
  const avgViews = prevViews.length ? prevViews.reduce((a, b) => a + b, 0) / prevViews.length : 0
  const peakDay = series.reduce((m, s) => (s.views > (m?.views ?? -1) ? s : m), series[0])
  const topSource = stats?.sources[0]
  const allLeads = canLeads ? await payload.count({ collection: 'leads', ...opts }) : zero
  const shortDay = (d: string) => new Intl.DateTimeFormat(dateLoc(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'))

  // one plain sentence, built from the real numbers
  const insight = [
    canLeads && (newLeads.totalDocs ? `${T('عندك')} ${fmtNum(newLeads.totalDocs)} ${T('طلب جديد مستني رد')}${todayLeads.totalDocs ? `${T('، منهم')} ${fmtNum(todayLeads.totalDocs)} ${T('النهارده')}` : ''}.` : T('كل الطلبات اتردّ عليها، شغل ممتاز.')),
    admin && stats && (stats.views ? `${T('الموقع اتشاف')} ${fmtNum(stats.views)} ${T('مرة')} ${range.label}${topSource ? `${T('، وأغلب الزوار جايين من')} ${topSource.label}` : ''}.` : T('لسه مفيش زيارات في الفترة دي.')),
    canProjects && !admin && `${fmtNum(published.totalDocs)} ${T('مشروع منشور على الموقع.')}`,
  ].filter(Boolean).join(' ')

  // bell popup: new leads + latest added projects, newest first
  const notes = [
    ...(leads.docs as Any[]).map((l) => ({ key: `l${l.id}`, kind: 'lead', isNew: l.leadStatus === 'new', at: l.createdAt as string, href: `/admin/collections/leads/${l.id}`, title: `${l.leadStatus === 'new' ? T('عميل جديد') : T('طلب عميل')}: ${l.name || ''}`, sub: name(l.project) || name(l.property) || (sourceLabel[l.source] && T(sourceLabel[l.source])) || '' })),
    ...(projects.docs as Any[]).map((p) => ({ key: `p${p.id}`, kind: 'project', isNew: false, at: p.createdAt as string, href: `/admin/collections/projects/${p.id}`, title: `${T('مشروع اتضاف')}: ${p.title || ''}`, sub: p._status === 'published' ? T('منشور') : T('مسودة') })),
  ].sort((a, b) => (b.at || '').localeCompare(a.at || '')).slice(0, 8)

  const statsRow: { pill: string; value: string; unit?: string; label: string; href: string }[] = [
    ...(admin ? [{ pill: T('النهارده'), value: fmtNum(todayVisitors), unit: T('زائر'), label: T('زوار اليوم'), href: '/admin/analytics?range=today' }] : []),
    ...(admin && stats ? [{ pill: range.label, value: fmtNum(stats.views), unit: T('مشاهدة'), label: T('مشاهدات الصفحات'), href: '/admin/analytics' }] : []),
    ...(canProjects ? [{ pill: T('منشور'), value: fmtNum(published.totalDocs), label: T('مشاريع منشورة'), href: '/admin/collections/projects' }] : []),
    ...(canProjects ? [{ pill: T('على الموقع'), value: fmtNum(properties.totalDocs), label: T('الوحدات'), href: '/admin/collections/properties' }] : []),
    ...(canPosts ? [{ pill: T('منشور'), value: fmtNum(posts.totalDocs), label: T('مقالات منشورة'), href: '/admin/collections/posts' }] : []),
  ].slice(0, 4)

  return (
    <div className="ys-dash nx">
      <header className="nx-top">
        <form action={canProjects ? '/admin/collections/projects' : '/admin/collections/leads'} className="nx-search">
          <span className="nx-circle" aria-hidden="true"><FontAwesomeIcon icon={faMagnifyingGlass} /></span>
          <input name="search" placeholder={canProjects ? T('ابحث عن مشروع...') : T('ابحث عن عميل...')} aria-label={T('بحث')} />
        </form>
        <div className="nx-top-btns">
          {canProjects && <a className="nx-pill-btn dark" href="/admin/collections/projects/create"><FontAwesomeIcon icon={faPlus} /> {T('مشروع جديد')}</a>}
          {canPosts && <a className="nx-pill-btn" href="/admin/collections/posts/create"><FontAwesomeIcon icon={faPlus} /> {T('مقال جديد')}</a>}
          {(canLeads || canProjects) && (
            <details className="nx-bell">
              <summary className="nx-circle big" title={T('الإشعارات')} aria-label={T('الإشعارات')}><FontAwesomeIcon icon={faBell} />{newLeads.totalDocs > 0 && <b>{newLeads.totalDocs}</b>}</summary>
              <div className="nx-pop" role="dialog" aria-label={T('الإشعارات')}>
                <div className="nx-pop-head"><b>{T('الإشعارات')}</b>{newLeads.totalDocs > 0 && <span className="nx-chip dark">{fmtNum(newLeads.totalDocs)} {T('جديد')}</span>}</div>
                <ul className="nx-pop-list">
                  {notes.map((n) => (
                    <li key={n.key} className={n.isNew ? 'is-new' : ''}>
                      <a href={n.href}>
                        <span className={`nx-pop-ico ${n.kind}`}><FontAwesomeIcon icon={n.kind === 'lead' ? faInbox : faBuilding} /></span>
                        <span className="nx-pop-txt"><b>{n.title}</b><small>{n.sub}</small></span>
                        <time>{fmtDate(n.at)}</time>
                      </a>
                    </li>
                  ))}
                  {notes.length === 0 && <li className="nx-pop-empty">{T('مفيش إشعارات لسه.')}</li>}
                </ul>
                {canLeads && <a className="nx-pop-all" href="/admin/collections/leads">{T('كل الطلبات')}</a>}
              </div>
              <BellCloser />
            </details>
          )}
        </div>
      </header>

      {demo && <p className="ys-demo"><FontAwesomeIcon icon={faCircleInfo} /> {T('أرقام الزيارات الحالية بيانات تجريبية للعرض فقط. الأرقام الحقيقية بتتسجل تلقائياً من أول ما الموقع يشتغل.')}</p>}

      <div className={`nx-hero${canLeads ? '' : ' no-score'}`}>
        <section className="nx-sum">
          <h1>{greet}{hi ? `، ${hi}` : ''}</h1>
          <p className="nx-sub">{T('ده ملخص الموقع النهارده.')}</p>
          <div className="nx-stats">
            {statsRow.map((k) => (
              <a key={k.label} className="nx-stat" href={k.href}>
                <span className="nx-chip">{k.pill}</span>
                <span className={`nx-num${k.value.length >= 5 ? ' nx-long' : k.value.length >= 4 ? ' nx-mid' : ''}`}>{k.value}{k.unit && <small>{k.unit}</small>}</span>
                <span className="nx-cap">{k.label}</span>
              </a>
            ))}
          </div>
          {admin && series.length > 1 && (
            <div className="nx-days" aria-label={T('الزيارات')}>
              {series.map((d, i) => i === series.length - 1 ? (
                <a key={d.day} className="nx-day on" href="/admin/analytics?range=today">
                  <span className="nx-day-date">{shortDay(d.day)}</span>
                  <b>{fmtNum(d.views)}</b><small>{T('مشاهدة النهارده')}</small>
                  <span className="nx-day-trend">{avgViews ? `${d.views >= avgViews ? '▲' : '▼'} ${Math.abs(Math.round(((d.views - avgViews) / avgViews) * 100))}%` : ''}</span>
                </a>
              ) : (
                <span key={d.day} className="nx-day" style={{ opacity: 0.45 + 0.55 * (d.views / Math.max(1, peakDay?.views || 1)) }} title={`${shortDay(d.day)} · ${fmtNum(d.views)} ${T('مشاهدة')}`} />
              ))}
            </div>
          )}
        </section>

        <section className="nx-card nx-insight">
          <h2>{T('ملخص ذكي')}</h2>
          <span className="nx-orb" aria-hidden="true" />
          <p>{insight || T('اختر القسم الذي تحتاجه من القائمة.')}</p>
        </section>

        {canLeads && (
          <a className="nx-card nx-score" href="/admin/collections/leads?where[leadStatus][equals]=new">
            <h2>{ownOnly ? T('طلباتك الجديدة') : T('طلبات جديدة')}</h2>
            <span className="nx-big">{fmtNum(newLeads.totalDocs)}</span>
            <span className="nx-of">{fmtNum(allLeads.totalDocs)} {T('إجمالي')}</span>
            <span className="nx-chip dark">{newLeads.totalDocs ? `${fmtNum(todayLeads.totalDocs)} ${T('النهارده')}` : T('تمام')}</span>
          </a>
        )}
      </div>

      <div className={`nx-row${admin && stats ? '' : ' slim'}`}>
        {admin && stats && (
          <section className="nx-card nx-tint navy">
            <div className="nx-head"><div><h2>{T('حركة الزيارات')}</h2><p>{T('الزوار يوم بيوم')} · {range.label}</p></div><a className="nx-arrow" href="/admin/analytics" aria-label={T('التفاصيل')}><FontAwesomeIcon icon={faArrowUp} /></a></div>
            <Wave values={series.map((s) => s.visitors)} label={T('رسم بياني للزيارات')} />
            <div className="nx-glass-row">
              <span><small>{T('الزوار')}</small><b>{fmtNum(stats.visitors)}</b></span>
              <span><small>{T('أعلى يوم')}</small><b>{peakDay && peakDay.views ? shortDay(peakDay.day) : '—'}</b></span>
              <span><small>{T('الموبايل')}</small><b>{stats.views ? `${Math.round((stats.devices.mobile / stats.views) * 100)}%` : '—'}</b></span>
            </div>
          </section>
        )}
        {admin && stats && (
          <section className="nx-card nx-tint orange">
            <div className="nx-head"><div><h2>{T('مشاهدات الصفحات')}</h2><p>{T('عدد المشاهدات كل يوم')}</p></div><a className="nx-arrow" href="/admin/analytics" aria-label={T('التفاصيل')}><FontAwesomeIcon icon={faArrowUp} /></a></div>
            <Bars values={series.map((s) => s.views)} label={T('مشاهدات الصفحات')} />
            <div className="nx-glass-row">
              <span><small>{T('الإجمالي')}</small><b>{fmtNum(stats.views)}</b></span>
              <span><small>{T('المصدر الأول')}</small><b>{topSource ? topSource.label : '—'}</b></span>
              <span><small>{T('النهارده')}</small><b>{fmtNum(last?.views || 0)}</b></span>
            </div>
          </section>
        )}
        {canLeads && (
          <section className="nx-card">
            <div className="nx-head"><div><h2>{ownOnly ? T('آخر طلباتك') : T('آخر طلبات العملاء')}</h2><p>{T('آخر الناس اللي كلمتك من الموقع')}</p></div><a className="nx-arrow" href="/admin/collections/leads" aria-label={T('الكل')}><FontAwesomeIcon icon={faArrowUp} /></a></div>
            <ul className="nx-rows">
              {(leads.docs as Any[]).slice(0, 5).map((l) => (
                <li key={l.id}>
                  <a href={`/admin/collections/leads/${l.id}`}><b>{l.name}</b><small>{name(l.project) || name(l.property) || (sourceLabel[l.source] && T(sourceLabel[l.source])) || fmtDate(l.createdAt)}</small></a>
                  <span className={`nx-chip${(l.leadStatus || 'new') === 'new' ? ' dark' : ''}`}>{T(leadStatusLabel[l.leadStatus] || 'جديد')}</span>
                  <span className="ys-row-actions"><Contact phone={l.phone} /></span>
                </li>
              ))}
            </ul>
            {leads.docs.length === 0 && <p className="ys-empty">{ownOnly ? T('لا توجد طلبات مسندة لك حتى الآن.') : T('لا توجد طلبات بعد. أول ما عميل يملأ نموذج في الموقع هيظهر هنا.')}</p>}
          </section>
        )}
      </div>

      <div className={`nx-row two${canProjects && admin && stats ? '' : ' one'}`}>
        {canProjects && (
          <section className="nx-card">
            <div className="nx-head"><div><h2>{T('آخر المشاريع المضافة')}</h2><p>{T('آخر حاجة اتضافت على الموقع')}</p></div><a className="nx-arrow" href="/admin/collections/projects" aria-label={T('الكل')}><FontAwesomeIcon icon={faArrowUp} /></a></div>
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
        {admin && stats && (
          <section className="nx-card">
            <div className="nx-head"><div><h2>{T('أكثر المشاريع مشاهدة')}</h2><p>{range.label}</p></div><a className="nx-arrow" href="/admin/analytics" aria-label={T('الإحصائيات')}><FontAwesomeIcon icon={faArrowUp} /></a></div>
            <BarList items={topProjects} empty={T('لم يشاهد أحد صفحات المشاريع في هذه الفترة بعد.')} />
            <div className="nx-sources">
              <h3>{T('مصادر الزيارات')}</h3>
              <BarList items={stats.sources.slice(0, 4).map((s) => ({ key: s.key, label: s.label, value: s.value }))} />
            </div>
          </section>
        )}
      </div>

      {canProjects && staleTotal > 0 && (
        <section className="nx-card ys-stale">
          <div className="nx-head"><div><h2>{T('محتاج مراجعة')} ({fmtNum(staleTotal)})</h2><p>{T('منشور ومحدش حدّثه من أكتر من 30 يوم. افتحه واتأكد إن السعر والحالة لسه صح.')}</p></div></div>
          <ul className="ys-list">
            {stale.slice(0, 6).map((d) => (
              <li key={`${d.kind}-${d.id}`} className="ys-item">
                <a className="ys-item-main" href={d.href}>
                  <span className="ys-item-txt"><b>{d.title || T('بدون اسم')}</b><small>{d.kind} · {T('آخر تحديث من')} {fmtNum(daysSince(d.updatedAt))} {T('يوم')}</small></span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!canProjects && !canLeads && !canPosts && (
        <section className="nx-card"><p className="ys-empty">{T('اختر القسم الذي تحتاجه من القائمة.')}</p></section>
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

/** Home for a developer company account: its own numbers, what's waiting for approval, and shortcuts. */
async function DevHome({ payload, user, locale }: { payload: Payload; user: Any; locale: 'ar' | 'en' }) {
  const d = devOf(user)
  if (!d) return <div className="ys-devhome"><h1>{T('أهلاً')}</h1><p>{T('الحساب ده لسه مش مربوط بشركة تطوير. كلّم الإدارة من «المحادثات».')}</p></div>
  const mine = { developer: { equals: d } }
  const base = { overrideAccess: true, depth: 0 } as const
  const [dev, projects, live, units, unitsLive, pending, rejected] = await Promise.all([
    payload.findByID({ collection: 'developers', id: d, locale, ...base, disableErrors: true }),
    payload.count({ collection: 'projects', where: mine, ...base }),
    payload.count({ collection: 'projects', where: { and: [mine, { _status: { equals: 'published' } }] }, ...base }),
    payload.count({ collection: 'properties', where: mine, ...base }),
    payload.count({ collection: 'properties', where: { and: [mine, { _status: { equals: 'published' } }] }, ...base }),
    payload.count({ collection: 'dev-requests', where: { and: [mine, { status: { equals: 'pending' } }] }, ...base }),
    payload.count({ collection: 'dev-requests', where: { and: [mine, { status: { equals: 'rejected' } }] }, ...base }),
  ])
  return (
    <div className="ys-devhome">
      <h1>{T('أهلاً')} {user.name || ''} 👋</h1>
      <p>{(dev as Any)?.name || ''} · {T('من هنا تضيف مشاريعك ووحداتك وتعدّل بيانات شركتك. أي تغيير بيوصل للإدارة، وبيظهر في الموقع بعد موافقتهم.')}</p>
      <div className="ys-devhome-grid">
        <a className="ys-devhome-card" href="/admin/collections/projects"><span>{T('مشاريعك')}</span><b>{fmtNum(projects.totalDocs)}</b><small>{fmtNum(live.totalDocs)} {T('منشور في الموقع')}</small></a>
        <a className="ys-devhome-card" href="/admin/collections/properties"><span>{T('وحداتك')}</span><b>{fmtNum(units.totalDocs)}</b><small>{fmtNum(unitsLive.totalDocs)} {T('منشور في الموقع')}</small></a>
        <a className="ys-devhome-card hot" href="/admin/requests"><span>{T('طلبات مستنية موافقة')}</span><b>{fmtNum(pending.totalDocs)}</b><small>{rejected.totalDocs ? `${fmtNum(rejected.totalDocs)} ${T('اترفض، شوف السبب')}` : T('هنبلغك أول ما يتقرر')}</small></a>
      </div>
      <div className="ys-devhome-actions">
        <a href="/admin/collections/projects/create">{T('+ مشروع جديد')}</a>
        <a href="/admin/collections/properties/create">{T('+ وحدة جديدة')}</a>
        <a className="alt" href={`/admin/collections/developers/${d}`}>{T('بيانات شركتي')}</a>
        <a className="alt" href="/admin/chats">{T('كلّم الإدارة')}</a>
      </div>
      <p className="ys-devhome-note">{T('بعد ما تخلّص اضغط «حفظ مسودة». الإدارة بتراجع وتنشر. لو محتاجين نعدّل حاجة هنبعتلك السبب هنا وفي «المحادثات».')}</p>
    </div>
  )
}
