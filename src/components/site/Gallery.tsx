'use client'
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EagerImg } from './EagerImg'
import { IcChevron, IcImages } from './Icons'
import { useLang } from './LangProvider'

export type Photo = { src: string; srcSet?: string; alt: string; card?: string; label?: string | null }

/** Photos of a project or unit. Tapping one opens all of them full screen inside the site: swipe, arrows, double tap to zoom, Esc or the phone's back button to close. */
export function Gallery({ photos, plans }: { photos: Photo[]; plans?: boolean }) {
  const en = useLang() === 'en'
  const dir = en ? 1 : -1
  const [open, setOpen] = useState<number | null>(null)
  const [at, setAt] = useState(0)
  const [cur, setCur] = useState(0)
  const [zoom, setZoom] = useState(false)
  const box = useRef<HTMLDialogElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const last = useRef<HTMLElement | null>(null)
  const isOpen = open !== null
  const idx = (el: HTMLElement) => Math.round(Math.abs(el.scrollLeft) / (el.clientWidth || 1))
  const to = useCallback((n: number, smooth = true) => {
    const el = track.current
    if (el) el.scrollTo({ left: dir * n * el.clientWidth, behavior: smooth ? 'smooth' : 'instant' })
  }, [dir])
  const show = (i: number) => (e: React.MouseEvent<HTMLElement>) => { last.current = e.currentTarget; setCur(i); setZoom(false); setOpen(i) }

  useEffect(() => {
    if (!isOpen) return
    const d = box.current
    d?.showModal()
    to(open, false)
    // the phone's back button closes the photos, not the page
    window.history.pushState({ ...window.history.state, photos: 1 }, '')
    const pop = () => setOpen(null)
    window.addEventListener('popstate', pop)
    const o = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('popstate', pop)
      document.documentElement.style.overflow = o
      last.current?.focus({ preventScroll: true })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen])

  const close = () => window.history.back()
  const key = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); to(Math.min(photos.length - 1, Math.max(0, cur + (e.key === 'ArrowRight' ? dir : -dir)))) }
  }
  const openLabel = en ? 'Open photo' : 'افتح الصورة'
  return (
    <>
      {plans ? (
        <div className="plans">{photos.map((p, i) => <figure key={i}><button type="button" className="g-item" aria-label={`${openLabel}: ${p.alt}`} onClick={show(i)}><img src={p.card || p.src} alt={p.alt} loading="lazy" /></button>{p.label && <figcaption>{p.label}</figcaption>}</figure>)}</div>
      ) : (
        <div className="gallery-box">
          <div className="gallery" onScroll={(e) => setAt(idx(e.currentTarget))}>
            {photos.map((p, i) => (
              <button key={i} type="button" className="g-item" aria-label={`${openLabel} ${i + 1}`} onClick={show(i)}>
                {i ? <img src={p.src} srcSet={p.srcSet} sizes="(max-width: 760px) 60vw, 25vw" alt={p.alt} loading="lazy" decoding="async" /> : <EagerImg src={p.src} srcSet={p.srcSet} sizes="(max-width: 760px) 60vw, 50vw" alt={p.alt} />}
              </button>
            ))}
          </div>
          {photos.length > 1 && <span className="g-count" aria-hidden="true" dir="ltr">{at + 1} / {photos.length}</span>}
          {photos.length > 1 && <button type="button" className="g-all" onClick={show(0)}><IcImages /> {en ? `All photos (${photos.length})` : `كل الصور (${photos.length})`}</button>}
        </div>
      )}
      {isOpen && createPortal(
        <dialog ref={box} className="lb" aria-label={en ? 'Photos' : 'الصور'} onCancel={(e) => { e.preventDefault(); close() }} onKeyDown={key}>
          <div className="lb-top"><span dir="ltr" aria-live="polite">{cur + 1} / {photos.length}</span><button type="button" className="lb-x" aria-label={en ? 'Close' : 'إغلاق'} onClick={close}>×</button></div>
          <div className={`lb-track${zoom ? ' zoomed' : ''}`} ref={track} onScroll={(e) => { if (e.target === e.currentTarget) { const n = idx(e.currentTarget); if (n !== cur) { setCur(n); setZoom(false) } } }}>
            {photos.map((p, i) => (
              <div key={i} className={`lb-slide${zoom && i === cur ? ' big' : ''}`} onDoubleClick={() => setZoom(!zoom)} onClick={(e) => { if (e.target === e.currentTarget) close() }}>
                {Math.abs(i - cur) <= 1 && <img src={p.src} alt={p.alt} draggable={false} />}
              </div>
            ))}
          </div>
          {cur > 0 && <button type="button" className="lb-nav prev" aria-label={en ? 'Previous' : 'السابق'} onClick={() => to(cur - 1)}><IcChevron /></button>}
          {cur < photos.length - 1 && <button type="button" className="lb-nav next" aria-label={en ? 'Next' : 'التالي'} onClick={() => to(cur + 1)}><IcChevron /></button>}
        </dialog>, document.body)}
    </>
  )
}
