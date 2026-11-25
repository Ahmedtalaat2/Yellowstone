'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { IcSearch } from './Icons'

const tabs = [
  { v: '', l: 'الكل' },
  { v: 'offplan', l: 'على الخارطة' },
  { v: 'ready', l: 'جاهز للسكن' },
  { v: 'rent', l: 'للإيجار' },
]

export function SearchBar({ areas }: { areas: { slug: string; name: string }[] }) {
  const router = useRouter()
  const [status, setStatus] = useState('')

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const p = new URLSearchParams()
    for (const [k, v] of fd.entries()) if (typeof v === 'string' && v.trim()) p.set(k, v.trim())
    if (status) p.set('status', status)
    router.push(`/projects${p.size ? `?${p}` : ''}`)
  }

  return (
    <div className="search-wrap reveal d3">
      <div className="search-tabs" role="tablist" aria-label="نوع البحث">
        {tabs.map((t) => (
          <button key={t.v} type="button" role="tab" aria-selected={status === t.v} className={status === t.v ? 'on' : ''} onClick={() => setStatus(t.v)}>
            {t.l}
          </button>
        ))}
      </div>
      <form className="search" onSubmit={submit} role="search">
        <div className="s-cell s-q">
          <IcSearch className="s-ic" />
          <div className="s-in">
            <label htmlFor="q">الموقع أو المشروع</label>
            <input id="q" name="q" list="areas-list" placeholder="مثال: دبي هيلز، دبي مارينا…" autoComplete="off" />
          </div>
          <datalist id="areas-list">{areas.map((a) => <option key={a.slug} value={a.name} />)}</datalist>
        </div>
        <div className="s-cell">
          <label htmlFor="type">نوع العقار</label>
          <select id="type" name="type" defaultValue="">
            <option value="">جميع الأنواع</option>
            <option value="apartment">شقة</option>
            <option value="villa">فيلا</option>
            <option value="townhouse">تاون هاوس</option>
            <option value="penthouse">بنتهاوس</option>
            <option value="studio">استوديو</option>
            <option value="commercial">تجاري</option>
          </select>
        </div>
        <div className="s-cell">
          <label htmlFor="beds">غرف النوم</label>
          <select id="beds" name="beds" defaultValue="">
            <option value="">أي عدد</option>
            <option value="0">استوديو</option>
            <option value="1">غرفة واحدة</option>
            <option value="2">غرفتان</option>
            <option value="3">3 غرف</option>
            <option value="4">4 غرف</option>
            <option value="5">5 غرف أو أكثر</option>
          </select>
        </div>
        <div className="s-cell">
          <label htmlFor="max">السعر حتى</label>
          <select id="max" name="max" defaultValue="">
            <option value="">أي سعر</option>
            <option value="1000000">1,000,000 درهم</option>
            <option value="2000000">2,000,000 درهم</option>
            <option value="3000000">3,000,000 درهم</option>
            <option value="5000000">5,000,000 درهم</option>
            <option value="10000000">10,000,000 درهم</option>
          </select>
        </div>
        <button className="s-go" type="submit"><IcSearch /> <span>ابحث</span></button>
      </form>
      {areas.length > 0 && (
        <div className="s-popular">
          <span>الأكثر بحثاً:</span>
          {areas.slice(0, 5).map((a) => <Link key={a.slug} href={`/areas/${a.slug}`}>{a.name}</Link>)}
        </div>
      )}
    </div>
  )
}
