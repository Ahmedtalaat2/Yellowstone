import Link from 'next/link'

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="Yellowstone Real Estate">
      <span className="logo-y">Y</span>
      <span>
        <span className="logo-w">YELLOWSTONE</span>
        <span className="logo-r">REAL ESTATE</span>
      </span>
    </Link>
  )
}
