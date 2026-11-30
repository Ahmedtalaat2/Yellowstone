import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCircleInfo } from '@fortawesome/free-solid-svg-icons'
import { isAdmin } from '../../access'
import { BarList, Delta, Legend, VisitsChart } from './Charts'
import { fmtNum, getRange, isDemo, loadViews, pageName, pct, previousRange, summarize } from './stats'
import { sourceLabel } from './Dashboard'
import '@fortawesome/fontawesome-svg-core/styles.css'
import { T, setLang } from './lang.server'

const startOf = (day: string) => new Date(new Date(day + 'T00:00:00Z').getTime() - 4 * 3600e3).toISOString()
const endOf = (day: string) => new Date(new Date(day + 'T00:00:00Z').getTime() + 20 * 3600e3 - 1).toISOString()

/** الإحصائيات والتقارير — manager only. */
export async function Analytics({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  setLang(req.i18n?.language)
  const user = req.user as any
  if (!user) redirect('/admin/login')
  const payload = req.payload
  const sp = (searchParams || {}) as Record<string, string | string[] | undefined>
  const range = getRange(sp, '30')
  const prev = previousRange(range)

  let body: React.ReactNode
  if (!isAdmin(user)) {
    body = <div className="ys-dash"><section className="ys-card"><p className="ys-empty">{T('الإحصائيات متاحة لمدير الموقع فقط.')}</p></section></div>
  } else {
    const [views, prevViews, leads, prevLeads] = await Promise.all([
      loadViews(payload, range),
      loadViews(payload, prev),
      payload.find({ collection: 'leads', where: { and: [{ createdAt: { greater_than_equal: startOf(range.from) } }, { createdAt: { less_than_equal: endOf(range.to) } }] }, pagination: false, depth: 0, select: { source: true, leadStatus: true }, overrideAccess: true }),
      payload.count({ collection: 'leads', where: { and: [{ createdAt: { greater_than_equal: startOf(prev.from) } }, { createdAt: { less_than_equal: endOf(prev.to) } }] }, overrideAccess: true }),
    ])
    const s = summarize(views, range)
    const p = summarize(prevViews, prev)
    const demo = isDemo(views)
    const conv = s.visitors ? (leads.docs.length / s.visitors) * 100 : 0
    const prevConv = p.visitors ? (prevLeads.totalDocs / p.visitors) * 100 : 0
    const bySource = new Map<string, number>()
    for (const l of leads.docs as any[]) bySource.set(l.source || 'website', (bySource.get(l.source || 'website') || 0) + 1)
    const ids = s.projects.slice(0, 8).map((x) => x.id)
    const projDocs = ids.length ? await payload.find({ collection: 'projects', where: { id: { in: ids } }, depth: 0, limit: 8, draft: true, select: { title: true }, locale: req.i18n?.language === 'en' ? 'en' : 'ar', overrideAccess: true }) : { docs: [] }
    const titles = new Map((projDocs.docs as any[]).map((d) => [d.id, d.title]))
    const deviceTotal = s.devices.mobile + s.devices.desktop || 1

    body = (
      <div className="ys-dash">
        <header className="ys-dash-head">
          <div><p className="ys-kicker">{range.label}</p><h1>{T('الإحصائيات والتقارير')}</h1></div>
        </header>

        <form className="ys-filter" method="get" action="/admin/analytics">
          <nav className="ys-seg" aria-label={T('الفترة')}>
            {[['today', 'اليوم'], ['7', '7 أيام'], ['30', '30 يوم'], ['90', '90 يوم']].map(([k, l]) => (
              <a key={k} href={`/admin/analytics?range=${k}`} className={range.key === k ? 'on' : ''}>{T(l)}</a>
            ))}
          </nav>
          <div className="ys-custom">
            <input type="hidden" name="range" value="custom" />
            <label><span>{T('من')}</span><input type="date" name="from" defaultValue={range.from} /></label>
            <label><span>{T('إلى')}</span><input type="date" name="to" defaultValue={range.to} /></label>
            <button className="ys-btn ys-btn-dark" type="submit">{T('عرض')}</button>
          </div>
        </form>

        {demo && <p className="ys-demo"><FontAwesomeIcon icon={faCircleInfo} /> {T('هذه الأرقام بيانات تجريبية للعرض فقط. الأرقام الحقيقية بتتسجل تلقائياً من زيارات الموقع الفعلية.')}</p>}

        <section className="ys-kpis" aria-label={T('ملخص')}>
          <Big label={T('إجمالي الزيارات')} value={fmtNum(s.views)} delta={pct(s.views, p.views)} />
          <Big label={T('المستخدمون')} value={fmtNum(s.visitors)} delta={pct(s.visitors, p.visitors)} />
          <Big label={T('صفحات لكل زائر')} value={s.visitors ? (s.views / s.visitors).toFixed(1) : '0'} />
          <Big label={T('طلبات العملاء')} value={fmtNum(leads.docs.length)} delta={pct(leads.docs.length, prevLeads.totalDocs)} />
          <Big label={T('نسبة التحويل')} value={`${conv.toFixed(1)}%`} delta={prevConv ? Math.round(((conv - prevConv) / prevConv) * 100) : 0} hint={T('طلبات ÷ زوار')} />
          <Big label={T('من الموبايل')} value={`${Math.round((s.devices.mobile / deviceTotal) * 100)}%`} />
        </section>

        <section className="ys-card">
          <div className="ys-card-head"><h2>{T('الزيارات حسب اليوم')}</h2><span className="ys-muted">{T('مقارنة بالفترة السابقة:')} <Delta v={pct(s.views, p.views)} /></span></div>
          <VisitsChart series={s.series} />
          <Legend />
        </section>

        <div className="ys-grid-2">
          <section className="ys-card">
            <div className="ys-card-head"><h2>{T('مصادر الزيارات')}</h2></div>
            <BarList items={s.sources.map((x) => ({ key: x.key, label: x.label, value: x.value }))} unit={' ' + T('زائر')} />
          </section>
          <section className="ys-card">
            <div className="ys-card-head"><h2>{T('أداء نماذج التواصل')}</h2></div>
            <BarList items={[...bySource.entries()].map(([k, v]) => ({ key: k, label: sourceLabel[k] ? T(sourceLabel[k]) : k, value: v, href: `/admin/collections/leads?where[source][equals]=${k}` })).sort((a, b) => b.value - a.value)} empty={T('لا توجد طلبات في هذه الفترة.')} unit={' ' + T('طلب')} />
          </section>
        </div>

        <div className="ys-grid-2">
          <section className="ys-card">
            <div className="ys-card-head"><h2>{T('الصفحات الأكثر مشاهدة')}</h2></div>
            <BarList items={s.pages.slice(0, 8).map((x) => ({ key: x.path, label: pageName(x.path), value: x.value }))} />
          </section>
          <section className="ys-card">
            <div className="ys-card-head"><h2>{T('أكثر المشاريع زيارة')}</h2></div>
            <BarList items={s.projects.slice(0, 8).map((x) => ({ key: x.id, label: titles.get(x.id) || `#${x.id}`, value: x.value, href: `/admin/collections/projects/${x.id}` }))} empty={T('لا توجد زيارات لصفحات المشاريع في هذه الفترة.')} />
          </section>
        </div>
      </div>
    )
  }

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={initPageResult.locale}
      params={params}
      payload={payload}
      permissions={initPageResult.permissions}
      searchParams={searchParams}
      user={user}
      visibleEntities={initPageResult.visibleEntities}
    >
      {body}
    </DefaultTemplate>
  )
}

function Big({ label, value, delta, hint }: { label: string; value: string; delta?: number; hint?: string }) {
  return (
    <div className="ys-kpi">
      <span className="ys-kpi-l">{label}{hint && <small> ({hint})</small>}</span>
      <span className="ys-kpi-v">{value}</span>
      {delta !== undefined && <Delta v={delta} />}
    </div>
  )
}
