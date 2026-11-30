import React from 'react'
import { fmtNum } from './stats'
import { T, dateLoc } from './lang.server'

const shortDay = (d: string) => new Intl.DateTimeFormat(dateLoc(), { day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(d + 'T00:00:00Z'))

/** Visits over time: soft area for page views, line for visitors. Pure SVG, scales to any width. */
export function VisitsChart({ series }: { series: { day: string; views: number; visitors: number }[] }) {
  const W = 640, H = 200, P = 8
  const max = Math.max(4, ...series.map((s) => s.views))
  const n = Math.max(1, series.length - 1)
  // RTL: oldest day on the right, newest on the left
  const x = (i: number) => W - P - (i / n) * (W - P * 2)
  const y = (v: number) => H - P - (v / max) * (H - P * 2)
  const line = (k: 'views' | 'visitors') => series.map((s, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(s[k]).toFixed(1)}`).join(' ')
  const area = `${line('views')} L${x(series.length - 1)},${H - P} L${x(0)},${H - P} Z`
  const ticks = series.length <= 8 ? series.map((_, i) => i) : [0, Math.floor(series.length / 3), Math.floor((2 * series.length) / 3), series.length - 1]
  return (
    <div className="ys-chart">
      <div className="ys-chart-y"><span>{fmtNum(max)}</span><span>{fmtNum(Math.round(max / 2))}</span><span>0</span></div>
      <div className="ys-chart-main">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={T('رسم بياني للزيارات')}>
          {[0.5, 1].map((f) => <line key={f} x1={P} x2={W - P} y1={y(max * f)} y2={y(max * f)} className="ys-grid" />)}
          <line x1={P} x2={W - P} y1={H - P} y2={H - P} className="ys-grid base" />
          <path d={area} className="ys-area" />
          <path d={line('views')} className="ys-line" vectorEffect="non-scaling-stroke" />
          <path d={line('visitors')} className="ys-line2" vectorEffect="non-scaling-stroke" />
          {series.map((s, i) => (
            <g key={s.day}>
              <rect x={x(i) - (W / series.length) / 2} y={0} width={W / series.length} height={H} className="ys-hit"><title>{`${shortDay(s.day)} · ${fmtNum(s.views)} ${T('مشاهدة')} · ${fmtNum(s.visitors)} ${T('زائر')}`}</title></rect>
            </g>
          ))}
        </svg>
        <div className="ys-chart-x">{ticks.map((i) => <span key={i} style={{ insetInlineEnd: `${(i / n) * 100}%` }}>{shortDay(series[i].day)}</span>)}</div>
      </div>
    </div>
  )
}

export function Legend() {
  return (
    <div className="ys-legend"><span><i className="a" />{T('مشاهدات الصفحات')}</span><span><i className="b" />{T('الزوار')}</span></div>
  )
}

/** Horizontal bars with labels: sources, pages, projects. */
export function BarList({ items, empty, unit = '' }: { items: { label: React.ReactNode; value: number; href?: string; key?: string | number }[]; empty?: string; unit?: string }) {
  if (!items.length) return <p className="ys-empty-s">{empty ?? T('لا توجد بيانات بعد')}</p>
  const max = Math.max(...items.map((i) => i.value), 1)
  const total = items.reduce((a, b) => a + b.value, 0) || 1
  return (
    <ul className="ys-bars">
      {items.map((i, k) => {
        const inner = (
          <>
            <span className="ys-bars-fill" style={{ width: `${Math.max(3, (i.value / max) * 100)}%` }} />
            <span className="ys-bars-l">{i.label}</span>
            <span className="ys-bars-v"><b>{fmtNum(i.value)}{unit}</b><small>{Math.round((i.value / total) * 100)}%</small></span>
          </>
        )
        return <li key={i.key ?? k}>{i.href ? <a href={i.href}>{inner}</a> : <div>{inner}</div>}</li>
      })}
    </ul>
  )
}

export function Delta({ v }: { v: number }) {
  if (!Number.isFinite(v) || v === 0) return <span className="ys-delta flat">{T('بدون تغيير')}</span>
  return <span className={`ys-delta ${v > 0 ? 'up' : 'down'}`}>{v > 0 ? '▲' : '▼'} {Math.abs(v)}%</span>
}
