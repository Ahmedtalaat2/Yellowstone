'use client'
import Link from 'next/link'
import { useRef, useState } from 'react'
import { EagerImg } from './EagerImg'
import { IcChevron } from './Icons'
import { useLang } from './LangProvider'

export type CardPhoto = { src: string; srcSet?: string }

/** Card photos you can flick through without opening the page. Only the first one is downloaded until the card is touched or pointed at. */
export function CardPhotos({ photos, href, title, first }: { photos: CardPhoto[]; href: string; title: string; first?: boolean }) {
  const track = useRef<HTMLDivElement>(null)
  const [live, setLive] = useState(false)
  const [at, setAt] = useState(0)
  const en = useLang() === 'en'
  const sizes = '(max-width: 760px) 60vw, 400px'
  const go = (n: number) => {
    const el = track.current
    if (el) el.scrollTo({ left: (en ? 1 : -1) * n * el.clientWidth, behavior: 'smooth' })
  }
  if (!photos.length) return <Link href={href} className="cp-one" tabIndex={-1} aria-hidden="true" />
  const wake = () => setLive(true)
  return (
    <div className="cp" onPointerEnter={wake} onTouchStart={wake} onFocus={wake}>
      <div className="cp-track" ref={track} onScroll={(e) => { wake(); setAt(Math.round(Math.abs(e.currentTarget.scrollLeft) / (e.currentTarget.clientWidth || 1))) }}>
        {photos.map((p, i) => (
          <Link key={i} href={href} className="cp-slide" tabIndex={-1} aria-hidden={i > 0 || undefined} prefetch={i ? false : undefined} draggable={false}>
            {i === 0 && first ? <EagerImg src={p.src} srcSet={p.srcSet} sizes={sizes} alt={title} draggable={false} /> : (i === 0 || live) && <img src={p.src} srcSet={p.srcSet} sizes={sizes} alt={i ? '' : title} loading="lazy" decoding="async" draggable={false} />}
          </Link>
        ))}
      </div>
      {photos.length > 1 && (
        <>
          {at > 0 && <button type="button" className="cp-nav prev" aria-label={en ? 'Previous photo' : 'الصورة السابقة'} onClick={() => go(at - 1)}><IcChevron /></button>}
          {at < photos.length - 1 && <button type="button" className="cp-nav next" aria-label={en ? 'Next photo' : 'الصورة التالية'} onClick={() => go(at + 1)}><IcChevron /></button>}
          <span className="cp-dots" aria-hidden="true">{photos.map((_, i) => <i key={i} className={i === at ? 'on' : ''} />)}</span>
        </>
      )}
    </div>
  )
}
