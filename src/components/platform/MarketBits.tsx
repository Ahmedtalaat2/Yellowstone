import type { Lang } from '@/lib/i18n'

const nf = new Intl.NumberFormat('en-US')
export const fmtNum = (n?: number | null) => (n == null ? '—' : nf.format(n))
export const fmtBig = (n?: number | null, lang: Lang = 'ar') => {
  if (n == null) return '—'
  const b = n >= 1e9, m = n >= 1e6
  const v = b ? n / 1e9 : m ? n / 1e6 : n
  const unit = b ? (lang === 'en' ? 'bn' : 'مليار') : m ? (lang === 'en' ? 'm' : 'مليون') : ''
  return `${v.toFixed(b || m ? 1 : 0)} ${unit}`.trim()
}

/** ▲ +3.2% / ▼ -1.1% like a stock board (numbers never mirrored). */
export function Change({ v }: { v: number | null }) {
  if (v == null) return <span className="mk-chg">—</span>
  const up = v > 0, flat = v === 0
  return <span dir="ltr" className={`mk-chg ${flat ? '' : up ? 'up' : 'down'}`}>{flat ? '●' : up ? '▲' : '▼'} {up ? '+' : ''}{v.toFixed(1)}%</span>
}

/** Tiny 12-month line, plain SVG. */
export function Spark({ values, w = 96, h = 28 }: { values: number[]; w?: number; h?: number }) {
  if (values.length < 2) return <span className="muted">—</span>
  const lo = Math.min(...values), hi = Math.max(...values)
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${((i / (values.length - 1)) * (w - 4) + 2).toFixed(1)},${(h - 2 - ((v - lo) / Math.max(1, hi - lo)) * (h - 4)).toFixed(1)}`).join(' ')
  const up = values[values.length - 1] >= values[0]
  return <svg className="mk-spark" viewBox={`0 0 ${w} ${h}`} width={w} height={h} aria-hidden="true"><path d={d} fill="none" stroke={up ? '#22C55E' : '#F97316'} strokeWidth="2" strokeLinejoin="round" /></svg>
}
