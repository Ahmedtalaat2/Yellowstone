import type { ChatTable as Table } from '@/lib/chatMarket'

/** The last 12 months as a small line; time always runs left to right. */
function Trend({ v }: { v: number[] }) {
  const lo = Math.min(...v), hi = Math.max(...v)
  const d = v.map((y, i) => `${i ? 'L' : 'M'}${((i / (v.length - 1)) * 72 + 3).toFixed(1)},${(21 - ((y - lo) / (hi - lo || 1)) * 17).toFixed(1)}`).join(' ')
  return <svg viewBox="0 0 78 24" width="78" height="24" fill="none" stroke={v[v.length - 1] >= v[0] ? '#157F3B' : '#C2410C'} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
}

type Cell = Table['rows'][number][number]
const Value = ({ c }: { c: Cell }) => {
  if (c.trend) return <Trend v={c.trend} />
  if (c.up !== undefined) return <b dir="ltr" className={c.up ? 'up' : 'down'}>{c.up ? '▲' : '▼'} {c.t}</b>
  return c.t ? <bdi>{c.t}</bdi> : <span aria-hidden="true">—</span>
}

/** Figures or a comparison under an answer of the chat. */
export function ChatTable({ table, rtl }: { table: Table; rtl: boolean }) {
  const { heads, rows } = table
  const name = (c: Cell) => (c.href ? <a href={c.href}>{c.t}</a> : c.t)
  return (
    <div className="cw-tb" dir={rtl ? 'rtl' : 'ltr'}>
      <table>
        <caption>{table.title}</caption>
        {heads.length > 0 && <thead><tr>{heads.map((h, i) => (h.t ? <th key={i} scope="col">{name(h)}</th> : <td key={i} />))}</tr></thead>}
        <tbody>{rows.map((r, i) => <tr key={i}><th scope="row">{name(r[0])}</th>{r.slice(1).map((c, k) => <td key={k}><Value c={c} /></td>)}</tr>)}</tbody>
      </table>
      <p>{table.foot}{table.link && <a href={table.link.href}>{table.link.t}</a>}</p>
    </div>
  )
}
