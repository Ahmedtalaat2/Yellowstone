'use client'
import { useEffect, useRef } from 'react'
import 'leaflet/dist/leaflet.css'

export type Pin = { id?: string; lat: number; lng: number; title: string; href: string; sub?: string; status?: string; img?: string }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

/**
 * Many pins on an OpenStreetMap map (Leaflet), inside our page.
 * Loaded only on pages that show it, so other pages stay light.
 */
export function MapView({ pins, height = 480, openLabel, label }: { pins: Pin[]; height?: number | string; openLabel: string; label: string }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let map: import('leaflet').Map | null = null
    let dead = false
    const marks = new Map<string, import('leaflet').Marker>()
    let lit: import('leaflet').Marker | undefined
    // pointing at a result card lights its pin
    const over = (e: Event) => {
      const id = (e.target as Element | null)?.closest?.('[data-pin]')?.getAttribute('data-pin') || ''
      const m = marks.get(id)
      if (m === lit) return
      lit?.getElement()?.classList.remove('on'); lit?.setZIndexOffset(0)
      m?.getElement()?.classList.add('on'); m?.setZIndexOffset(1000)
      lit = m
    }
    document.addEventListener('pointerover', over, { passive: true })
    import('leaflet').then((L) => {
      if (dead || !box.current) return
      map = L.map(box.current, { scrollWheelZoom: false, attributionControl: true })
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map)
      const group = L.featureGroup()
      for (const p of pins) {
        const icon = L.divIcon({ className: `pf-pin ${p.status ? `st-${p.status}` : ''}`, html: '<span></span>', iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -26] })
        const html = `<div class="pf-pop">${p.img ? `<img src="${esc(p.img)}" alt="" loading="lazy">` : ''}<b>${esc(p.title)}</b>${p.sub ? `<small>${esc(p.sub)}</small>` : ''}<a href="${esc(p.href)}">${esc(openLabel)}</a></div>`
        const m = L.marker([p.lat, p.lng], { icon, title: p.title, alt: p.title }).bindPopup(html, { maxWidth: 240 }).addTo(group)
        if (p.id) marks.set(p.id, m)
      }
      group.addTo(map)
      if (pins.length) map.fitBounds(group.getBounds(), { padding: [30, 30], maxZoom: 15 })
      else map.setView([25.2, 55.27], 10) // Dubai
      // let the page scroll on phones; zoom with buttons / pinch
      map.on('focus', () => map?.scrollWheelZoom.enable())
      map.on('blur', () => map?.scrollWheelZoom.disable())
    })
    return () => { dead = true; document.removeEventListener('pointerover', over); map?.remove() }
  }, [pins, openLabel])
  return <div ref={box} className="pf-leaflet" style={{ height }} role="region" aria-label={label} />
}
