import React from 'react'
import { adminLatin } from './fonts'

const Lockup = ({ size = 1, sub = 'REAL ESTATE' }: { size?: number; sub?: string }) => (
  <span className="ys-lockup" style={{ fontFamily: adminLatin.style.fontFamily, fontSize: `${size}em` }}>
    <span className="ys-lockup-y">Y</span>
    <span className="ys-lockup-t">
      <span className="ys-lockup-w">YELLOWSTONE</span>
      <span className="ys-lockup-r" aria-hidden="true">
        {sub.split('').map((c, i) => <span key={i}>{c === ' ' ? ' ' : c}</span>)}
      </span>
    </span>
  </span>
)

/** Login screen logo */
export const Logo = () => <Lockup size={1.6} sub="ADMIN PANEL" />

/** Small icon (breadcrumb / header) */
export const Icon = () => (
  <span style={{ fontFamily: adminLatin.style.fontFamily, fontSize: 26, fontWeight: 600, color: '#F2A900', lineHeight: 1 }}>Y</span>
)

export { Lockup }
