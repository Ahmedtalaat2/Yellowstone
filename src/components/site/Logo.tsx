import Link from 'next/link'

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Yellowstone Real Estate">
      <span className="logo-y">Y</span>
      <span className="logo-t">
        <span className="logo-w">YELLOWSTONE</span>
        <span className="logo-r" aria-hidden="true">{'REAL ESTATE'.split('').map((c, i) => <span key={i}>{c === ' ' ? '\u00A0' : c}</span>)}</span>
      </span>
    </Link>
  )
}
