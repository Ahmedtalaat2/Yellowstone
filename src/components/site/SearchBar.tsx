'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { IcSearch } from './Icons'
import { Dropdown } from './Dropdown'

const tabs = [
  { v: '', l: 'الكل' },
  { v: 'offplan', l: 'على الخارطة' },
  { v: 'ready', l: 'جاهز للسكن' },
  { v: 'rent', l: 'للإيجار' },
]

const typeOpts = [
  { v: '', l: 'جميع الأنواع' },
  { v: 'apartment', l: 'شقة' },
  { v: 'villa', l: 'فيلا' },
  { v: 'townhouse', l: 'تاون هاوس' },
  { v: 'penthouse', l: 'بنتهاوس' },
  { v: 'studio', l: 'استوديو' },
  { v: 'commercial', l: 'تجاري' },
]
const bedOpts = [
  { v: '', l: 'أي عدد' },
  { v: '0', l: 'استوديو' },
  { v: '1', l: 'غرفة واحدة' },
  { v: '2', l: 'غرفتان' },
  { v: '3', l: '3 غرف' },
  { v: '4', l: '4 غرف' },
  { v: '5', l: '5 غرف أو أكثر' },
]
const priceOpts = [
  { v: '', l: 'أي سعر' },
  { v: '1000000', l: '1,000,000 درهم' },
  { v: '2000000', l: '2,000,000 درهم' },
  { v: '3000000', l: '3,000,000 درهم' },
  { v: '5000000', l: '5,000,000 درهم' },
  { v: '10000000', l: '10,000,000 درهم' },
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
            <label htmlFor="q" className="s-label">الموقع أو المشروع</label>
            <input id="q" name="q" placeholder="ابحث باسم المنطقة أو المشروع" autoComplete="off" />
          </div>
        </div>
        <Dropdown name="type" label="نوع العقار" options={typeOpts} />
        <Dropdown name="beds" label="غرف النوم" options={bedOpts} />
        <Dropdown name="max" label="السعر حتى" options={priceOpts} />
        <button className="s-go" type="submit"><IcSearch /> <span>ابحث</span></button>
      </form>
      {areas.length > 0 && (
        <div className="s-popular">
          <span className="s-pop-label">الأكثر بحثاً</span>
          {areas.slice(0, 5).map((a) => <Link key={a.slug} href={`/areas/${a.slug}`} className="s-chip">{a.name}</Link>)}
        </div>
      )}
    </div>
  )
}
