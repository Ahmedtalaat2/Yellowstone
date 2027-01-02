import type { CSSProperties, ReactNode } from 'react'

/** Full-screen page head with a softly blurred photo behind white text (area and developer pages). */
export function CoverHero({ img, imgSmall, children }: { img?: string; imgSmall?: string; children: ReactNode }) {
  return (
    <section className="cover-hero">
      {img ? <div className="cover-hero-bg" style={{ '--cv': `url(${img})`, '--cv-s': `url(${imgSmall || img})` } as CSSProperties} aria-hidden="true" /> : null}
      <div className="cover-hero-in container">{children}</div>
    </section>
  )
}
