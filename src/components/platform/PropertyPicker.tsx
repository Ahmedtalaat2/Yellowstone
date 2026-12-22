'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

type Opt = { v: string; l: string }
/** Three quick questions (goal, budget, area), then the matching units show on the same page. */
export function PropertyPicker({ areas, base, lang, init }: { areas: Opt[]; base: string; lang: 'ar' | 'en'; init?: { g?: string; b?: string; a?: string } }) {
  const ar = lang !== 'en'
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [g, setG] = useState(init?.g || '')
  const [b, setB] = useState(init?.b || '')
  const goals: Opt[] = ar
    ? [{ v: 'live', l: 'أسكن فيه' }, { v: 'invest', l: 'استثمار' }, { v: 'rent', l: 'أأجّر' }]
    : [{ v: 'live', l: 'To live in' }, { v: 'invest', l: 'To invest' }, { v: 'rent', l: 'To rent' }]
  const budgets: Opt[] = g === 'rent'
    ? (ar ? [{ v: '0-80000', l: 'لحد 80 ألف في السنة' }, { v: '80000-150000', l: '80 – 150 ألف' }, { v: '150000-300000', l: '150 – 300 ألف' }, { v: '300000-', l: 'أكتر من 300 ألف' }]
          : [{ v: '0-80000', l: 'Up to 80k a year' }, { v: '80000-150000', l: '80k – 150k' }, { v: '150000-300000', l: '150k – 300k' }, { v: '300000-', l: 'Over 300k' }])
    : (ar ? [{ v: '0-1000000', l: 'لحد مليون' }, { v: '1000000-2000000', l: '1 – 2 مليون' }, { v: '2000000-5000000', l: '2 – 5 مليون' }, { v: '5000000-', l: 'أكتر من 5 مليون' }]
          : [{ v: '0-1000000', l: 'Up to 1M' }, { v: '1000000-2000000', l: '1M – 2M' }, { v: '2000000-5000000', l: '2M – 5M' }, { v: '5000000-', l: 'Over 5M' }])
  const go = (a: string) => router.push(`${base}?g=${g}&b=${b}&a=${a}#results`)
  const qs = [ar ? 'بتدوّر على عقار عشان إيه؟' : 'What is it for?', ar ? 'ميزانيتك قد إيه؟' : 'What is your budget?', ar ? 'في أي منطقة؟' : 'Which area?']
  const list = step === 0 ? goals : step === 1 ? budgets : [{ v: 'any', l: ar ? 'أي منطقة' : 'Any area' }, ...areas]
  const pick = (v: string) => { if (step === 0) { setG(v); setB(''); setStep(1) } else if (step === 1) { setB(v); setStep(2) } else go(v) }
  return (
    <div className="picker">
      <div className="picker-dots" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      <small className="picker-n">{ar ? `سؤال ${step + 1} من 3` : `Question ${step + 1} of 3`}</small>
      <h2>{qs[step]}</h2>
      <div className={`picker-opts${step === 2 ? ' many' : ''}`}>
        {list.map((o) => <button key={o.v} type="button" onClick={() => pick(o.v)}>{o.l}</button>)}
      </div>
      {step > 0 && <button type="button" className="picker-back" onClick={() => setStep(step - 1)}>{ar ? '→ رجوع' : '← Back'}</button>}
    </div>
  )
}
