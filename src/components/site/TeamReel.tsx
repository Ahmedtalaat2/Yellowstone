'use client'
import Link from 'next/link'
import { useEffect, useRef } from 'react'

export type ReelPerson = { id: number | string; name: string; role: string; img: string }

const SPEED = 34 // px a second
const EASE = 420 // ms the strip takes to gather or lose speed, so it never starts or stops with a jerk
const FLING = 1800 // px a second, the most a throw can give

/**
 * The team on a slow endless arc (Ahmed 2027-01-01): faces in grey, the one passing the middle rises and turns to colour.
 * Each card wraps round on its own, so there is no seam. A throw carries on and eases back to the slow walk. It rests under the mouse, a finger or keyboard focus, and off screen.
 */
export function TeamReel({ people, href, rtl, label }: { people: ReelPerson[]; href: string; rtl: boolean; label: string }) {
  const box = useRef<HTMLDivElement>(null)
  // enough cards to cover a wide screen, always whole rounds of the team so the order never breaks
  const rounds = Math.ceil(16 / people.length)
  const cards = Array.from({ length: rounds }, () => people).flat()

  useEffect(() => {
    const el = box.current
    if (!el) return
    const els = [...el.children] as HTMLElement[]
    const still = window.matchMedia('(prefers-reduced-motion: reduce)')
    let w = 0, card = 0, step = 1, total = 1, off = 0, last = 0, raf = 0
    let seen = false, hover = false, focus = false, grab: { x: number; off: number } | null = null, moved = false
    let v = (rtl ? 1 : -1) * SPEED, px = 0, pt = 0
    const measure = () => {
      w = el.clientWidth
      card = els[0].offsetWidth
      step = card + (parseFloat(getComputedStyle(el).getPropertyValue('--gap')) || 16)
      total = step * els.length
    }
    const draw = () => {
      for (let i = 0; i < els.length; i++) {
        // distance of the card's middle from the middle of the strip, always within half a round either way
        const d = ((((i * step + off + total / 2) % total) + total) % total) - total / 2
        const u = d / step
        const shown = Math.abs(d) < w / 2 + step
        els[i].style.visibility = shown ? 'visible' : 'hidden'
        if (!shown) continue
        els[i].style.transform = `translate3d(${(w / 2 + d - card / 2).toFixed(2)}px, ${(11 * (Math.sqrt(u * u + 0.2) - 0.447)).toFixed(2)}px, 0)`
        els[i].classList.toggle('on', Math.abs(u) <= 0.5)
      }
    }
    const tick = (now: number) => {
      const dt = Math.min(now - last, 64)
      last = now
      if (!grab) {
        const aim = hover || focus || still.matches ? 0 : (rtl ? 1 : -1) * SPEED
        v = aim + (v - aim) * Math.exp(-dt / EASE)
        if (Math.abs(v) > 0.5) { off = (off + (v * dt) / 1000) % total; draw() }
      }
      raf = requestAnimationFrame(tick)
    }
    const run = () => { cancelAnimationFrame(raf); if (seen) { last = performance.now(); raf = requestAnimationFrame(tick) } }
    measure(); draw()
    const ro = new ResizeObserver(() => { measure(); draw() })
    ro.observe(el)
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; run() })
    io.observe(el)

    const enter = (e: PointerEvent) => { if (e.pointerType === 'mouse') hover = true }
    const leave = () => { hover = false }
    const down = (e: PointerEvent) => { if (e.button === 0) { grab = { x: e.clientX, off }; moved = false; v = 0; px = e.clientX; pt = e.timeStamp } }
    const move = (e: PointerEvent) => {
      if (!grab) return
      const dx = e.clientX - grab.x
      if (Math.abs(dx) > 6) moved = true
      const t = e.timeStamp - pt
      if (t > 0) { v = v * 0.4 + ((e.clientX - px) / t) * 1000 * 0.6; px = e.clientX; pt = e.timeStamp }
      if (moved) { off = grab.off + dx; draw() }
    }
    const up = (e: PointerEvent) => {
      if (!grab) return
      grab = null
      // held still before letting go, or only a tap: no throw
      v = moved && e.timeStamp - pt < 90 ? Math.max(-FLING, Math.min(FLING, v)) : 0
    }
    // sideways swipe on a laptop touchpad
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return
      e.preventDefault()
      v = 0; off = (off - e.deltaX) % total; draw()
    }
    const click = (e: MouseEvent) => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false } }
    const fin = (e: FocusEvent) => {
      if (!(e.target as HTMLElement).matches(':focus-visible')) return
      focus = true
      el.scrollLeft = 0
      const i = els.indexOf(e.target as HTMLElement)
      if (i >= 0) { v = 0; off = -i * step; draw() }
    }
    const fout = () => { focus = false }
    const nodrag = (e: Event) => e.preventDefault()
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointerleave', leave)
    el.addEventListener('pointerdown', down)
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    el.addEventListener('wheel', wheel, { passive: false })
    el.addEventListener('click', click, true)
    el.addEventListener('focusin', fin)
    el.addEventListener('focusout', fout)
    el.addEventListener('dragstart', nodrag)
    return () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
      el.removeEventListener('pointerdown', down)
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      el.removeEventListener('wheel', wheel)
      el.removeEventListener('click', click, true)
      el.removeEventListener('focusin', fin)
      el.removeEventListener('focusout', fout)
      el.removeEventListener('dragstart', nodrag)
    }
  }, [rtl, cards.length])

  return (
    <div className="reel" ref={box} role="group" aria-label={label}>
      {cards.map((p, i) => (
        <Link key={i} href={href} prefetch={false} className="reel-card" style={{ '--i': i } as React.CSSProperties} aria-hidden={i >= people.length || undefined} tabIndex={i >= people.length ? -1 : undefined}>
          <img src={p.img} alt="" loading="lazy" draggable={false} />
          <span className="reel-cap" dir={rtl ? 'rtl' : 'ltr'}><b>{p.name}</b>{p.role && <small>{p.role}</small>}</span>
        </Link>
      ))}
    </div>
  )
}
