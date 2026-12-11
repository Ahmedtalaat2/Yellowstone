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

/** Smooth wave through the values (for the tinted trend card). Oldest on the right in RTL. */
export function Wave({ values, rtl = true, label }: { values: number[]; rtl?: boolean; label?: string }) {
  const W = 600, H = 170, P = 10
  const vals = values.length > 1 ? values : [0, ...(values.length ? values : [0])]
  const max = Math.max(1, ...vals)
  const n = vals.length - 1
  const x = (i: number) => (rtl ? W - P - (i / n) * (W - P * 2) : P + (i / n) * (W - P * 2))
  const y = (v: number) => H - 18 - (v / max) * (H - 48)
  const pts = vals.map((v, i) => [x(i), y(v)] as const)
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2
    d += ` C${mx.toFixed(1)},${y0.toFixed(1)} ${mx.toFixed(1)},${y1.toFixed(1)} ${x1.toFixed(1)},${y1.toFixed(1)}`
  }
  const top = Math.max(...vals)
  const peak = vals.indexOf(top)
  return (
    <svg className="nx-wave" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label}>
      <path d={`${d} L${pts[n][0]},${H} L${pts[0][0]},${H} Z`} className="nx-wave-fill" />
      <path d={d} className="nx-wave-line" vectorEffect="non-scaling-stroke" />
      <path d={d} className="nx-wave-dash" vectorEffect="non-scaling-stroke" transform="translate(0 16)" />
      {top > 0 && peak >= 0 && <circle cx={pts[peak][0]} cy={pts[peak][1]} r="5" className="nx-wave-dot" />}
    </svg>
  )
}

/** Thin vertical bars (one per value) with a soft dashed trend line. */
export function Bars({ values, label }: { values: number[]; label?: string }) {
  const max = Math.max(1, ...values)
  return (
    <div className="nx-bars" role="img" aria-label={label}>
      {values.map((v, i) => <i key={i} style={{ height: `${Math.max(6, (v / max) * 100)}%` }} />)}
    </div>
  )
}
