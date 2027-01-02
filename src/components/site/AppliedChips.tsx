import Link from 'next/link'
import { lp, type Lang } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { featureLabel, statusLabel, typeLabel } from '@/lib/format'
import { PKEYS, query, without, type PF, type PKey } from '@/lib/projectFilters'

export type PNames = { areas: { slug?: string | null; name: string }[]; devs: { slug?: string | null; name: string }[] }

export const chipLabel = (f: PF, k: PKey, lang: Lang, n: PNames): string => {
  const v = f[k] || ''
  const x = tp2(lang).filters
  switch (k) {
    case 'q': return `“${v}”`
    case 'status': return statusLabel(v, lang)
    case 'type': return typeLabel(v, lang)
    case 'feature': return featureLabel(v, lang)
    case 'area': return n.areas.find((a) => a.slug === v)?.name || v
    case 'developer': return n.devs.find((a) => a.slug === v)?.name || v
    case 'beds': return v === '0' ? x.studio : `${x.beds}: ${v}${v === '5' ? '+' : ''}`
    case 'min': return `${x.min}: ${Number(v).toLocaleString('en-US')}`
    case 'max': return `${x.max}: ${Number(v).toLocaleString('en-US')}`
  }
}

/** What the visitor picked, above the results; each one goes away with a tap. */
export function AppliedChips({ lang, f, path, names, keep }: { lang: Lang; f: PF; path: string; names: PNames; keep?: Record<string, string> }) {
  const on = PKEYS.filter((k) => f[k])
  if (!on.length) return null
  const x = tp2(lang).filters
  return (
    <div className="pf-chips" role="group" aria-label={x.title}>
      {on.map((k) => <Link key={k} className="chip on" href={lp(lang, `${path}${query(without(f, k), keep)}`)} aria-label={`${chipLabel(f, k, lang, names)} ×`}>{chipLabel(f, k, lang, names)} <span aria-hidden="true">×</span></Link>)}
      <Link className="chip" href={lp(lang, path)}>{x.clear}</Link>
    </div>
  )
}
