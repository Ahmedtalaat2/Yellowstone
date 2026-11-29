'use client'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { IcSearch } from './Icons'
import { Dropdown } from './Dropdown'
import { useLang } from './LangProvider'
import { dicts, lp, type Dict } from '@/lib/i18n'

const opts = (x: Dict) => {
  const a = x.search
  return {
    tabs: [{ v: '', l: a.all }, { v: 'offplan', l: a.offplan }, { v: 'ready', l: a.ready }, { v: 'rent', l: a.rent }],
    typeOpts: [{ v: '', l: a.all }, ...a.types.map(([v, l]) => ({ v, l }))],
    bedOpts: [{ v: '', l: a.all }, { v: '0', l: a.studio }, ...['1', '2', '3', '4'].map((n) => ({ v: n, l: n })), { v: '5', l: '+5' }],
    priceOpts: [{ v: '', l: a.all }, ...[1, 2, 3, 5, 10].map((n) => ({ v: String(n * 1000000), l: a.upTo(n) }))],
  }
}

export function SearchBar({ areas }: { areas: { slug: string; name: string }[] }) {
  const router = useRouter()
  const [status, setStatus] = useState('')
  const lang = useLang()
  const x = dicts[lang]
  const a = x.search
  const { tabs, typeOpts, bedOpts, priceOpts } = opts(x)

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    const p = new URLSearchParams()
    for (const [k, v] of fd.entries()) if (typeof v === 'string' && v.trim()) p.set(k, v.trim())
    if (status) p.set('status', status)
    router.push(lp(lang, `/projects${p.size ? `?${p}` : ''}`))
  }

  return (
    <div className="search-wrap reveal d3">
      <div className="search-tabs" role="tablist" aria-label={a.tabsLabel}>
        {tabs.map((t) => (
          <button key={t.v} data-v={t.v} type="button" role="tab" aria-selected={status === t.v} className={status === t.v ? 'on' : ''} onClick={() => setStatus(t.v)}>
            {t.l}
          </button>
        ))}
      </div>
      <form className="search" onSubmit={submit} role="search">
        <div className="s-cell s-q">
          <IcSearch className="s-ic" />
          <div className="s-in">
            <label htmlFor="q" className="s-label sr-only">{a.location}</label>
            <input id="q" name="q" placeholder={a.placeholder} autoComplete="off" />
          </div>
        </div>
        <Dropdown name="type" label={a.type} options={typeOpts} />
        <Dropdown name="beds" label={a.beds} options={bedOpts} />
        <Dropdown name="max" label={a.price} options={priceOpts} />
        <button className="s-go" type="submit"><IcSearch /> <span>{a.go}</span></button>
      </form>
      {areas.length > 0 && (
        <div className="s-popular">
          <span className="s-pop-label">{a.popular}</span>
          {areas.slice(0, 5).map((ar) => <Link key={ar.slug} href={lp(lang, `/areas/${ar.slug}`)} className="s-chip">{ar.name}</Link>)}
        </div>
      )}
    </div>
  )
}
