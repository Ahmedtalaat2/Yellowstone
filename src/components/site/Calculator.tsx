'use client'
import { useState } from 'react'

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

export function Calculator({ price }: { price?: number | null }) {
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
      <b>حاسبة التمويل العقاري</b>
      <label>سعر العقار (درهم)</label>
      <input className="input ltr" type="number" value={p || ''} placeholder="اكتب سعر الوحدة" min={0} onChange={(e) => setP(Number(e.target.value) || 0)} style={{ marginTop: 6, textAlign: 'right' }} />
      <label>الدفعة المقدمة <span className="ltr">{down}%</span></label>
      <input type="range" min={20} max={80} step={5} value={down} onChange={(e) => setDown(Number(e.target.value))} />
      <label>مدة التمويل <span>{years} سنة</span></label>
      <input type="range" min={5} max={25} value={years} onChange={(e) => setYears(Number(e.target.value))} />
      <label>نسبة الفائدة السنوية <span className="ltr">{rate}%</span></label>
      <input type="range" min={2} max={8} step={0.25} value={rate} onChange={(e) => setRate(Number(e.target.value))} />
      <div className="res"><span>القسط الشهري التقريبي</span><b className="ltr">{p > 0 ? `${nf.format(monthly)} AED` : '—'}</b></div>
      <p style={{ fontSize: 12, opacity: .5, marginTop: 10 }}>تقدير استرشادي فقط، والقيمة النهائية حسب البنك.</p>
    </div>
  )
}
