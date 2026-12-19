'use client'
import { useEffect, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { formatPrice } from '@/lib/fmt'
import { useMember } from './MemberProvider'

type Item = { kind: 'property' | 'project'; slug: string; title: string; img?: string; price?: number | null; purpose?: string }
const KEY = 'jx-recent'
const read = (): Item[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

/** Remembers the last units / projects opened (in this browser only). */
export function RecordRecent({ item }: { item: Item }) {
  useEffect(() => {
    if (!item.slug) return
    try { localStorage.setItem(KEY, JSON.stringify([item, ...read().filter((x) => !(x.kind === item.kind && x.slug === item.slug))].slice(0, 12))) } catch {}
  }, [item])
  return null
}

/** Home page for a returning visitor: "أكمل من حيث توقفت" + (signed in) new units in their areas and price drops. */
export function ForYou() {
  const lang = useLang()
  const x = tp2(lang).acct
  const { member } = useMember()
  const [recent, setRecent] = useState<Item[]>([])
  const [mine, setMine] = useState<{ newUnits: Item[]; drops: (Item & { before: number })[] } | null>(null)
  useEffect(() => { setRecent(read().slice(0, 6)) }, [])
  useEffect(() => {
    if (!member) return
    fetch(`/api/members/for-you?lang=${lang}`, { credentials: 'include', cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then(setMine).catch(() => {})
  }, [member, lang])
  const row = (title: string, items: (Item & { before?: number })[]) =>
    items.length ? (
      <section className="pf-foryou" aria-label={title}>
        <h2 className="h3">{title}</h2>
        <div className="pf-strip">
          {items.map((it) => (
            <a key={`${it.kind}-${it.slug}`} href={lp(lang, `/${it.kind === 'project' ? 'projects' : 'properties'}/${it.slug}`)} className="pf-mini">
              {it.img ? <img src={it.img} alt="" loading="lazy" /> : <span className="ph" />}
              <b>{it.title}</b>
              {it.price ? <small>{it.before ? <s>{formatPrice(it.before, lang)}</s> : null} {formatPrice(it.price, lang)}</small> : null}
            </a>
          ))}
        </div>
      </section>
    ) : null
  if (!recent.length && !mine) return null
  return (
    <div className="container pf-foryou-wrap">
      {row(x.drops, mine?.drops || [])}
      {row(x.continue, recent)}
      {row(x.newForYou, mine?.newUnits || [])}
    </div>
  )
}
