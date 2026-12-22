'use client'
import { useEffect, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { lp, t } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { formatNumber, formatPrice, mediaUrl, typeLabel } from '@/lib/fmt'
import { readCompare, writeCompare } from './compareStore'

type Any = Record<string, any>
const name = (v: any) => (v && typeof v === 'object' ? v.name || v.title || '' : '')

/** Side-by-side table of up to 3 units (price, size, price per sqft, beds, area, developer, status, service charge). */
export function CompareTable() {
  const lang = useLang()
  const x = tp2(lang).compare
  const u = t(lang).units
  const tp = t(lang).prop
  const [docs, setDocs] = useState<Any[] | null>(null)
  useEffect(() => {
    const load = async () => {
      const ids = readCompare()
      if (!ids.length) return setDocs([])
      const sp = new URLSearchParams({ depth: '1', limit: '3', locale: lang })
      ids.forEach((id, i) => sp.set(`where[id][in][${i}]`, String(id)))
      try {
        const r = await fetch(`/api/properties?${sp}`)
        const j = await r.json()
        setDocs(ids.map((id) => j.docs.find((d: Any) => d.id === id)).filter(Boolean))
      } catch { setDocs([]) }
    }
    load()
    window.addEventListener('jx-compare', load)
    return () => window.removeEventListener('jx-compare', load)
  }, [lang])

  if (docs === null) return <p className="muted">…</p>
  if (!docs.length) return <div className="empty"><p>{x.empty}</p><a className="btn btn-dark" href={lp(lang, '/properties')} style={{ marginTop: 14 }}>{t(lang).nav.units}</a></div>

  const ppsf = (d: Any) => (d.price && d.size ? Math.round(d.price / d.size) : null)
  const best = (vals: (number | null)[], low = true) => { const v = vals.filter((n): n is number => n != null); return v.length > 1 ? (low ? Math.min(...v) : Math.max(...v)) : null }
  const bestPrice = best(docs.map((d) => d.price ?? null))
  const bestPpsf = best(docs.map(ppsf))
  const bestSize = best(docs.map((d) => d.size ?? null), false)
  const rows: [string, (d: Any) => React.ReactNode, ((d: Any) => boolean)?][] = [
    [x.rows.price, (d) => (d.price ? formatPrice(d.price, lang) : t(lang).card.onRequest), (d) => d.price === bestPrice],
    [x.rows.size, (d) => (d.size ? `${formatNumber(d.size)} ${u.sqft}` : '—'), (d) => d.size === bestSize],
    [x.rows.ppsf, (d) => (ppsf(d) ? formatPrice(ppsf(d), lang) : '—'), (d) => ppsf(d) === bestPpsf],
    [x.rows.beds, (d) => (d.bedrooms === 0 ? u.studio : d.bedrooms ?? '—')],
    [x.rows.area, (d) => name(d.area) || '—'],
    [x.rows.developer, (d) => name(d.developer) || '—'],
    [x.rows.status, (d) => (d.completion === 'offplan' ? tp.offplan : tp.ready)],
    [x.rows.handover, (d) => (typeof d.project === 'object' && d.project?.handover) || '—'],
    [lang === 'en' ? 'Payment plan' : 'خطة الدفع', (d) => { const pl = (typeof d.project === 'object' && d.project?.paymentPlan) || []; return pl.length ? pl.map((m: Any) => `${m.percent}%`).join(' / ') : '—' }],
    [x.rows.service, (d) => (d.serviceCharge ? `${d.serviceCharge} ${tp2(lang).unit.perSqft}` : '—')],
  ]
  return (
    <div className="pf-ccards" style={{ '--n': docs.length } as React.CSSProperties}>
      {docs.map((d) => (
        <article key={d.id} className="pf-ccard">
          <a href={lp(lang, `/properties/${d.slug}`)} className="pf-ccard-head">
            {mediaUrl(d.heroImage, 'card') && <img src={mediaUrl(d.heroImage, 'card')} alt="" />}
            <b>{d.title}</b>
          </a>
          <div className="pf-ccard-sub">
            <small>{typeLabel(d.type, lang)}</small>
            <button type="button" onClick={() => writeCompare(readCompare().filter((n) => n !== d.id))}>{x.remove}</button>
          </div>
          <dl>
            {rows.map(([label, cell, isBest]) => (
              <div key={label} className={isBest?.(d) ? 'best' : ''}><dt>{label}</dt><dd>{cell(d)}</dd></div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  )
}
