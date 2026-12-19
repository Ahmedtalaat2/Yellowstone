'use client'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { useMember } from './MemberProvider'

/** Header: "دخول" (opens the sign-in window) or "حسابي". */
export function AccountLink() {
  const lang = useLang()
  const x = tp2(lang).acct
  const { member, login } = useMember()
  if (member === undefined) return <span className="pf-acct-ph" aria-hidden="true" />
  if (member) return <a className="lang-btn pf-acct" href={lp(lang, '/account')}><span aria-hidden="true">●</span> {x.account}</a>
  return <button type="button" className="lang-btn pf-acct" onClick={() => login()}>{x.signIn}</button>
}
