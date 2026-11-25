'use client'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { IcSearch } from './Icons'

const tabs = [
  { v: '', l: 'الكل' },
  { v: 'offplan', l: 'على الخارطة' },
  { v: 'ready', l: 'جاهز للسكن' },
  { v: 'rent', l: 'للإيجار' },
]
const chips = [
  { v: 'post-handover', l: 'سداد بعد الاستلام' },
  { v: 'golden-visa', l: 'مؤهل للإقامة الذهبية' },
  { v: 'waterfront', l: 'إطلالة بحرية' },
  { v: 'luxury', l: 'فاخر' },
]

export function SearchBar({ areas }: { areas: { slug: string; name: string }[] }) {
  const router = useRouter()
  const [status, setStatus] = useState('')
  const [feature, setFeature] = useState('')

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const p = new URLSearchParams()
    for (const [k, v] of fd.entries()) if (typeof v === 'string' && v.trim()) p.set(k, v.trim())
    if (status) p.set('status', status)
    if (feature) p.set('feature', feature)
    router.push(`/projects${p.size ? `?${p}` : ''}`)
  }

  return (
    <form className="search reveal d3" onSubmit={submit} role="search">
      <div className="search-tabs" role="tablist">
        {tabs.map((t) => (
          <button key={t.v} type="button" role="tab" aria-selected={status === t.v} className={status === t.v ? 'on' : ''} onClick={() => setStatus(t.v)}>
            {t.l}
          </button>
        ))}
      </div>
      <div className="search-fields">
        <div className="field">
          <label htmlFor="q">ابحث</label>
          <input id="q" name="q" list="areas-list" placeholder="اسم المشروع، المنطقة أو المطوّر" autoComplete="off" />
          <datalist id="areas-list">{areas.map((a) => <option key={a.slug} value={a.name} />)}</datalist>
        </div>
        <div className="field">
          <label htmlFor="type">نوع العقار</label>
          <select id="type" name="type" defaultValue="">
            <option value="">الكل</option>
            <option value="apartment">شقة</option>
            <option value="villa">فيلا</option>
            <option value="townhouse">تاون هاوس</option>
            <option value="penthouse">بنتهاوس</option>
            <option value="studio">استوديو</option>
            <option value="commercial">تجاري</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="beds">غرف النوم</label>
          <select id="beds" name="beds" defaultValue="">
            <option value="">أي عدد</option>
            <option value="0">استوديو</option>
            <option value="1">1</option>
            <option value="2">2</option>
            <option value="3">3</option>
            <option value="4">4</option>
            <option value="5">+5</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="max">الميزانية القصوى (درهم)</label>
          <select id="max" name="max" defaultValue="">
            <option value="">بدون حد</option>
            <option value="1000000">1 مليون</option>
            <option value="2000000">2 مليون</option>
            <option value="3000000">3 مليون</option>
            <option value="5000000">5 مليون</option>
            <option value="10000000">10 مليون</option>
          </select>
        </div>
        <button className="search-go" type="submit"><IcSearch /> بحث</button>
      </div>
      <div className="search-chips">
        {chips.map((c) => (
          <button key={c.v} type="button" className={`chip${feature === c.v ? ' on' : ''}`} onClick={() => setFeature(feature === c.v ? '' : c.v)}>
            {c.l}
          </button>
        ))}
      </div>
    </form>
  )
}
