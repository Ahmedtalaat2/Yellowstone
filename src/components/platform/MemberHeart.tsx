'use client'
import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faHeart as faHeartSolid } from '@fortawesome/free-solid-svg-icons'
import { faHeart } from '@fortawesome/free-regular-svg-icons'
import { useLang } from '../site/LangProvider'
import { tp2 } from '@/lib/i18n-platform'
import { useMember } from './MemberProvider'

/** ❤️ on a unit: saved to the member's account; not signed in → small sign-in window, then saved. */
export function MemberHeart({ id, title, className = '' }: { id: number; title: string; className?: string }) {
  const lang = useLang()
  const x = tp2(lang).acct
  const { member, login, toggleFav } = useMember()
  const [busy, setBusy] = useState(false)
  const on = Boolean(member?.favProperties?.includes(id))
  const click = async (e: React.MouseEvent) => {
    e.preventDefault(); e.stopPropagation()
    if (busy) return
    if (!member) return login({ title: x.saveTitle, sub: x.saveSub, then: () => toggleFav('property', id, true) })
    setBusy(true)
    await toggleFav('property', id, !on)
    setBusy(false)
  }
  return (
    <button type="button" className={`pf-heart${on ? ' on' : ''} ${className}`} aria-pressed={on} aria-label={`${title} ❤`} onClick={click}>
      <FontAwesomeIcon icon={on ? faHeartSolid : faHeart} aria-hidden="true" />
    </button>
  )
}
