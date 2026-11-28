'use client'
import { useEffect, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHeart as faHeartSolid } from '@fortawesome/free-solid-svg-icons'
import { faHeart } from '@fortawesome/free-regular-svg-icons'

const KEY = 'ys-favs'
const read = (): string[] => { try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] } }

/** Favourite heart on project cards: outline white, turns solid red when tapped (saved in this browser). */
export function FavButton({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false)
  useEffect(() => { setOn(read().includes(id)) }, [id])
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    const next = !on
    setOn(next)
    try {
      const list = read().filter((x) => x !== id)
      if (next) list.push(id)
      localStorage.setItem(KEY, JSON.stringify(list))
    } catch {}
  }
  return (
    <button type="button" className={`fav${on ? ' on' : ''}`} data-fav={id} aria-pressed={on} aria-label={on ? `إزالة ${title} من المفضلة` : `إضافة ${title} للمفضلة`} onClick={toggle}>
      <FontAwesomeIcon icon={faHeart} className="fav-o" aria-hidden="true" />
      <FontAwesomeIcon icon={faHeartSolid} className="fav-s" aria-hidden="true" />
    </button>
  )
}
