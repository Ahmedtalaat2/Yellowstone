import React from 'react'

export const Logo = () => (
  <div style={{ display: 'flex', alignItems: 'center', gap: 14, color: '#C9A24A' }}>
    <span style={{ fontFamily: 'Georgia, serif', fontSize: 54, lineHeight: 1 }}>Y</span>
    <span style={{ display: 'flex', flexDirection: 'column', fontFamily: 'Georgia, serif', letterSpacing: '0.3em', fontSize: 18 }}>
      YELLOWSTONE
      <small style={{ fontSize: 9, letterSpacing: '0.4em', opacity: 0.8 }}>REAL ESTATE · ADMIN</small>
    </span>
  </div>
)

export const Icon = () => (
  <span style={{ fontFamily: 'Georgia, serif', fontSize: 26, color: '#C9A24A', lineHeight: 1 }}>Y</span>
)
