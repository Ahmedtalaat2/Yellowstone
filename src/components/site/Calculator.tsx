'use client'
import { useState } from 'react'
import { useLang, useT } from './LangProvider'

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

export function Calculator({ price }: { price?: number | null }) {
  const c = useT().calc
  const en = useLang() === 'en'
  const [p, setP] = useState<number>(price || 0)
  const [down, setDown] = useState(20)
  const [years, setYears] = useState(25)
  const [rate, setRate] = useState(4.5)
  const loan = p * (1 - down / 100)
  const r = rate / 100 / 12
  const n = years * 12
  const monthly = r ? (loan * r) / (1 - Math.pow(1 + r, -n)) : loan / n
  return (
    <div className="calc">
      <b>{c.title}</b>
      <label>{c.price}</label>
      <input className="input ltr" type="number" value={p || ''} placeholder={c.pricePh} min={0} onChange={(e) => setP(Number(e.target.value) || 0)} style={{ marginTop: 6, textAlign: 'start' }} />
      <label>{c.down} <span className="ltr">{down}%</span></label>
      <input type="range" min={20} max={80} step={5} value={down} onChange={(e) => setDown(Number(e.target.value))} />
      <label>{c.years} <span>{c.yearsN(years)}</span></label>
      <input type="range" min={5} max={25} value={years} onChange={(e) => setYears(Number(e.target.value))} />
      <label>{c.rate} <span className="ltr">{rate}%</span></label>
      <input type="range" min={2} max={8} step={0.25} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
      <div className="res"><span>{c.monthly}</span><b>{p > 0 ? (en ? `AED ${nf.format(monthly)}` : `${nf.format(monthly)} درهم`) : '—'}</b></div>
      <p style={{ fontSize: 12, opacity: .5, marginTop: 10 }}>{c.note}</p>
    </div>
  )
}
