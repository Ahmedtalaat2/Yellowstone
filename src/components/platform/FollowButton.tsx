'use client'
import { useLang } from '../site/LangProvider'
import { useMember } from './MemberProvider'

/** "تابع" on area and developer pages: adds it to the client's account, new projects / units then show in their bell. */
export function FollowButton({ kind, id, name }: { kind: 'area' | 'developer'; id: number; name: string }) {
  const lang = useLang()
  const en = lang === 'en'
  const { member, login, follow } = useMember()
  const list = kind === 'area' ? member?.followAreas : member?.followDevs
  const on = Boolean(list?.includes(id))
  const click = () => {
    if (member) return follow(kind, id, !on)
    login({
      title: en ? `Follow ${name}` : `تابع ${name}`,
      sub: en ? 'Sign in with your e-mail and we will show you every new project, unit and price change here.' : 'سجّل بالإيميل، وهنوريك كل مشروع ووحدة جديدة وأي تغيّر في الأسعار هنا.',
      then: () => follow(kind, id, true),
    })
  }
  return (
    <button type="button" className={`follow-btn${on ? ' on' : ''}`} aria-pressed={on} onClick={click}>
      <span aria-hidden="true">{on ? '✓' : '+'}</span> {on ? (en ? 'Following' : 'بتتابعه') : (en ? 'Follow' : 'تابع')}
    </button>
  )
}
