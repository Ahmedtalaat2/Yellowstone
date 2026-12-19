/** Small price line from the price history (no chart library: plain SVG, light on the page). */
export function PriceSpark({ points, label, width = 260, height = 64 }: { points: { date: string; price: number }[]; label: string; width?: number; height?: number }) {
  const pts = [...points].sort((a, b) => a.date.localeCompare(b.date))
  if (pts.length < 2) return null
  const xs = pts.map((p) => new Date(p.date).getTime())
  const ys = pts.map((p) => p.price)
  const [x0, x1] = [Math.min(...xs), Math.max(...xs)]
  const [y0, y1] = [Math.min(...ys), Math.max(...ys)]
  const pad = 6
  const X = (x: number) => pad + ((x - x0) / Math.max(1, x1 - x0)) * (width - pad * 2)
  const Y = (y: number) => height - pad - ((y - y0) / Math.max(1, y1 - y0)) * (height - pad * 2)
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(xs[i]).toFixed(1)},${Y(p.price).toFixed(1)}`).join(' ')
  const up = ys[ys.length - 1] >= ys[0]
  const change = ((ys[ys.length - 1] - ys[0]) / ys[0]) * 100
  return (
    <figure className="pf-spark">
      <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} role="img" aria-label={`${label}: ${change >= 0 ? '+' : ''}${change.toFixed(1)}%`}>
        <path d={d} fill="none" stroke={up ? '#157F3B' : '#C2410C'} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={X(xs[xs.length - 1])} cy={Y(ys[ys.length - 1])} r="3.5" fill={up ? '#157F3B' : '#C2410C'} />
      </svg>
      <figcaption><span>{label}</span><b dir="ltr" className={up ? 'up' : 'down'}>{change >= 0 ? '▲ +' : '▼ '}{change.toFixed(1)}%</b></figcaption>
    </figure>
  )
}
