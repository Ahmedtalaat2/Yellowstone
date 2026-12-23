'use client'
import { useState } from 'react'

/** Rental return of a unit: gross and net yield, monthly rent, payback years. Price comes filled in. */
export function RoiCalc({ price, rent, costs, lang }: { price: number; rent: number; costs: number; lang: 'ar' | 'en' }) {
  const ar = lang !== 'en'
  const [p, setP] = useState(price)
  const [r, setR] = useState(rent)
  const [c, setC] = useState(costs)
  const fees = Math.round(p * 0.04)
  const total = p + fees
  const net = r - c
  const gross = p ? (r / p) * 100 : 0
  const netY = total ? (net / total) * 100 : 0
  const years = net > 0 ? total / net : 0
  const n = (v: number) => Math.round(v).toLocaleString('en-US')
  const pct = (v: number) => `${v.toFixed(1)}%`
  const field = (label: string, v: number, set: (x: number) => void) => (
    <label className="roi-f">
      <span>{label}</span>
      <span className="roi-in"><input type="number" inputMode="numeric" min={0} value={v || ''} onChange={(e) => set(Math.max(0, Number(e.target.value) || 0))} /><em>{ar ? 'درهم' : 'AED'}</em></span>
    </label>
  )
  return (
    <div className="roi">
      <div className="roi-ins">
        {field(ar ? 'سعر الوحدة' : 'Unit price', p, setP)}
        {field(ar ? 'الإيجار في السنة' : 'Rent per year', r, setR)}
        {field(ar ? 'المصاريف في السنة' : 'Costs per year', c, setC)}
      </div>
      <div className="roi-out">
        <div className="roi-big"><small>{ar ? 'العائد الصافي' : 'Net yield'}</small><b>{pct(netY)}</b></div>
        <div><small>{ar ? 'العائد الإجمالي' : 'Gross yield'}</small><b>{pct(gross)}</b></div>
        <div><small>{ar ? 'الإيجار في الشهر' : 'Rent per month'}</small><b>{n(r / 12)}</b></div>
        <div><small>{ar ? 'صافي الدخل في السنة' : 'Net income per year'}</small><b>{n(net)}</b></div>
        <div><small>{ar ? 'ترجع فلوسك في' : 'Pays back in'}</small><b>{years ? `${years.toFixed(1)} ${ar ? 'سنة' : 'yrs'}` : '—'}</b></div>
      </div>
      <p className="roi-note">{ar ? `العائد الصافي محسوب على السعر + رسوم الدائرة 4% (${n(fees)} درهم).` : `Net yield uses price + 4% DLD fee (AED ${n(fees)}).`}</p>
    </div>
  )
}
