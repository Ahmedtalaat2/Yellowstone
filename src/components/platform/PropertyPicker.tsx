'use client'
import { useRouter } from 'next/navigation'
import { useMemo, useState } from 'react'
import { pickerFlow, pickerSegments, type PickerStep } from '@/lib/picker'

type Opt = { v: string; l: string }
/**
 * Asks who the client is first (family, first home, rental income, growth, golden visa, tenant),
 * then only the questions that matter for that kind of buyer. Answers go in the address so results are shareable.
 */
export function PropertyPicker({ areas, base, lang, init }: { areas: Opt[]; base: string; lang: 'ar' | 'en'; init?: Record<string, string> }) {
  const ar = lang !== 'en'
  const router = useRouter()
  const [ans, setAns] = useState<Record<string, string>>(init?.s ? init : {})
  const [step, setStep] = useState(0)
  const [multi, setMulti] = useState<string[]>([])
  const seg = ans.s || ''
  const steps: PickerStep[] = useMemo(() => {
    const first: PickerStep = { key: 's', q: ar ? 'إنت مين فيهم؟' : 'Which one is you?', opts: pickerSegments(lang).map((x) => ({ v: x.v, l: x.l, d: x.d })) }
    return seg ? [first, ...pickerFlow(seg, lang, areas)] : [first]
  }, [seg, lang, areas, ar])
  const cur = steps[step] || steps[0]
  const total = seg ? steps.length : 5
  const finish = (a: Record<string, string>) => {
    const q = new URLSearchParams(Object.entries(a).filter(([, v]) => v))
    router.push(`${base}?${q.toString()}#results`)
  }
  const pick = (v: string) => {
    const a = cur.key === 's' ? { s: v } : { ...ans, [cur.key]: v }
    setAns(a)
    setMulti([])
    const next = cur.key === 's' ? 1 : step + 1
    const len = cur.key === 's' ? 1 + pickerFlow(v, lang, areas).length : steps.length
    if (next >= len) finish(a)
    else setStep(next)
  }
  const toggle = (v: string) => setMulti((m) => (m.includes(v) ? m.filter((x) => x !== v) : [...m, v]))
  return (
    <div className="picker">
      <div className="picker-dots" aria-hidden="true">{Array.from({ length: total }, (_, i) => <i key={i} className={i <= step ? 'on' : ''} />)}</div>
      <small className="picker-n">{ar ? `سؤال ${step + 1} من ${total}` : `Question ${step + 1} of ${total}`}</small>
      <h2>{cur.q}</h2>
      {cur.hint && <p className="picker-hint">{cur.hint}</p>}
      <div className={`picker-opts${cur.opts.length > 8 ? ' many' : ''}${cur.key === 's' ? ' seg' : ''}`}>
        {cur.opts.map((o) =>
          cur.multi ? (
            <button key={o.v} type="button" aria-pressed={multi.includes(o.v)} className={multi.includes(o.v) ? 'on' : ''} onClick={() => toggle(o.v)}>{o.l}</button>
          ) : (
            <button key={o.v} type="button" onClick={() => pick(o.v)}>{o.l}{o.d && <small>{o.d}</small>}</button>
          ),
        )}
      </div>
      {cur.multi && (
        <div className="picker-multi">
          <button type="button" className="picker-go" onClick={() => pick(multi.join(',') || 'none')}>{multi.length ? (ar ? `تمام (${multi.length})` : `Done (${multi.length})`) : ar ? 'مش فارقة معايا' : 'No preference'}</button>
        </div>
      )}
      {step > 0 && <button type="button" className="picker-back" onClick={() => { setMulti([]); setStep(step - 1) }}>{ar ? '→ رجوع' : '← Back'}</button>}
    </div>
  )
}
