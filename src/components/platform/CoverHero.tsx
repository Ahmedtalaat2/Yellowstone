import type { ReactNode } from 'react'

/** Full-screen page head with a softly blurred photo behind white text (area and developer pages). */
export function CoverHero({ img, children }: { img?: string; children: ReactNode }) {
  return (
    <section className="cover-hero">
      {img ? <div className="cover-hero-bg" style={{ backgroundImage: `url(${img})` }} aria-hidden="true" /> : null}
      <div className="cover-hero-in container">{children}</div>
    </section>
  )
}
