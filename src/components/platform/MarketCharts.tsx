/**
 * Small, server-drawn SVG charts for market figures (no chart library, no client JS).
 * Numbers and time always run left to right, also on Arabic pages.
 */
const nf = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 })
let uid = 0

type P = { label: string; value: number | null }

const MONTHS = { ar: ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] }
export const monthLabel = (ym: string, lang: string) => { const m = Number(ym.slice(5, 7)); return m ? `${MONTHS[lang === 'en' ? 'en' : 'ar'][m - 1]} ${ym.slice(2, 4)}` : ym }

/** Line with a soft gradient fill, last value dotted, min / max guides and first / last month under it. */
export function AreaChart({ points, color = '#FF5E14', h = 120, dark = false, title }: { points: P[]; color?: string; h?: number; dark?: boolean; title?: string }) {
  const pts = points.filter((p) => p.value != null) as { label: string; value: number }[]
  if (pts.length < 2) return null
  const id = `ac${++uid}`
  const W = 320, top = 8, bottom = h - 22
  const lo = Math.min(...pts.map((p) => p.value)), hi = Math.max(...pts.map((p) => p.value))
  const pad = (hi - lo) * 0.12 || hi * 0.05 || 1
  const y = (v: number) => top + (1 - (v - (lo - pad)) / (hi + pad - (lo - pad))) * (bottom - top)
  const x = (i: number) => 6 + (i / (pts.length - 1)) * (W - 12)
  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const area = `${line} L${x(pts.length - 1).toFixed(1)},${bottom} L${x(0).toFixed(1)},${bottom} Z`
  const last = pts[pts.length - 1]
  const grid = dark ? 'rgba(255,255,255,.08)' : 'rgba(7,35,75,.08)'
  const svg = (
    <svg className="mc-chart" viewBox={`0 0 ${W} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0.25, 0.5, 0.75].map((f) => <line key={f} x1="0" x2={W} y1={top + f * (bottom - top)} y2={top + f * (bottom - top)} stroke={grid} strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={x(pts.length - 1)} cy={y(last.value)} r="4" fill={color} stroke={dark ? '#0B2A55' : '#fff'} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  )
  return (
    <figure className={`mc${dark ? ' dark' : ''}`} role="img" aria-label={title} style={{ height: h }}>
      {svg}
      <figcaption className="mc-axis" dir="ltr"><span>{pts[0].label}</span><span>{last.label}</span></figcaption>
      <span className="mc-max" dir="ltr">{nf.format(hi)}</span>
    </figure>
  )
}

/** Monthly bars; the last month is highlighted. */
export function BarChart({ points, color = '#FF5E14', h = 120, dark = false, title }: { points: P[]; color?: string; h?: number; dark?: boolean; title?: string }) {
  const pts = points.map((p) => ({ ...p, value: p.value ?? 0 }))
  if (pts.length < 2 || !pts.some((p) => p.value)) return null
  const W = 320, top = 8, bottom = h - 22
  const hi = Math.max(...pts.map((p) => p.value)) || 1
  const gap = 4, bw = (W - gap * (pts.length - 1)) / pts.length
  const muted = dark ? 'rgba(255,255,255,.18)' : 'rgba(7,35,75,.14)'
  const svg = (
    <svg className="mc-chart" viewBox={`0 0 ${W} ${h}`} preserveAspectRatio="none" aria-hidden="true">
      {pts.map((p, i) => {
        const bh = Math.max(2, (p.value / hi) * (bottom - top))
        const lastOne = i === pts.length - 1
        return <rect key={i} x={i * (bw + gap)} y={bottom - bh} width={bw} height={bh} rx="3" fill={lastOne ? color : muted}><title>{`${p.label}: ${nf.format(p.value)}`}</title></rect>
      })}
    </svg>
  )
  return (
    <figure className={`mc${dark ? ' dark' : ''}`} role="img" aria-label={title} style={{ height: h }}>
      {svg}
      <figcaption className="mc-axis" dir="ltr"><span>{pts[0].label}</span><span>{pts[pts.length - 1].label}</span></figcaption>
    </figure>
  )
}

/** A few labelled bars side by side (e.g. this month / last month / a year ago). */
export function CompareBars({ items, dark = false, max, suffix = '' }: { items: { label: string; value: number | null; on?: boolean }[]; dark?: boolean; max?: number; suffix?: string }) {
  const hi = max ?? Math.max(1, ...items.map((i) => i.value || 0))
  return (
    <div className={`mc-cbars${dark ? ' dark' : ''}`}>
      {items.map((it) => (
        <div key={it.label} className={it.on ? 'on' : ''}>
          <span>{it.label}</span>
          <i><b style={{ width: `${Math.round(((it.value || 0) / hi) * 100)}%` }} /></i>
          <em dir="ltr">{it.value == null ? '—' : nf.format(it.value) + suffix}</em>
        </div>
      ))}
    </div>
  )
}
