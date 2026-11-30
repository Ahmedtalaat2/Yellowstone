'use client'
import { useState } from 'react'
import { useLang, useT } from './LangProvider'

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

/** Payment plan calculator: the amount of each stage for a given price.
 *  The markup carries data-* attributes so the static copy of the site (assets/site.js) can run it too. */
export function PlanCalc({ price, steps }: { price?: number | null; steps: { label: string; percent: number }[] }) {
  const tp = useT().project
  const en = useLang() === 'en'
  const [p, setP] = useState<number>(price || 0)
  const money = (v: number) => (en ? `AED ${nf.format(v)}` : `${nf.format(v)} درهم`)
  const total = steps.reduce((a, b) => a + (b.percent || 0), 0)
  return (
    <div className="plan-calc" data-plancalc data-cur={en ? 'en' : 'ar'}>
      <b className="pc-title">{tp.calcTitle}</b>
      <label className="pc-label" htmlFor="pc-price">{tp.calcPrice}</label>
      <input id="pc-price" className="input ltr" type="number" inputMode="numeric" min={0} value={p || ''} placeholder={tp.calcPh} data-pc-price onChange={(e) => setP(Number(e.target.value) || 0)} />
      <ul className="pc-rows">
        {steps.map((st, i) => (
          <li key={i}><span>{st.label} <small className="ltr">{st.percent}%</small></span><b data-pc-pct={st.percent}>{p > 0 ? money((p * st.percent) / 100) : '—'}</b></li>
        ))}
        <li className="pc-total"><span>{tp.calcTotal} <small className="ltr">{total}%</small></span><b data-pc-pct={total}>{p > 0 ? money((p * total) / 100) : '—'}</b></li>
      </ul>
    </div>
  )
}
