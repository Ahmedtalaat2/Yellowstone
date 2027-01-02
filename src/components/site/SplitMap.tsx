'use client'
import dynamic from 'next/dynamic'
import { useEffect, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faList, faMapLocationDot } from '@fortawesome/free-solid-svg-icons'
import type { Pin } from '../platform/MapView'

const MapView = dynamic(() => import('../platform/MapView').then((m) => m.MapView), { ssr: false, loading: () => <div className="split-wait" /> })

/** Results with their map beside them on computers; on smaller screens one button swaps the list and the map. The map only loads when it is on show. */
export function SplitMap({ pins, openLabel, mapLabel, listLabel, children }: { pins: Pin[]; openLabel: string; mapLabel: string; listLabel: string; children: React.ReactNode }) {
  const [wide, setWide] = useState(false)
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const m = window.matchMedia('(min-width: 1101px)')
    const on = () => setWide(m.matches)
    on(); m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  if (!pins.length) return <>{children}</>
  return (
    <div className={`split${open ? ' map-on' : ''}`}>
      <div className="split-list">{children}</div>
      <div className="split-map">{(wide || open) && <MapView pins={pins} height="100%" openLabel={openLabel} label={mapLabel} />}</div>
      <button type="button" className="split-btn" aria-pressed={open} onClick={() => { setOpen(!open); document.querySelector('.split')?.scrollIntoView({ block: 'start' }) }}>
        <FontAwesomeIcon icon={open ? faList : faMapLocationDot} aria-hidden="true" /> {open ? listLabel : mapLabel}
      </button>
    </div>
  )
}
