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
  if (member) return <a className="lang-btn pf-acct pf-acct-in" href={lp(lang, '/account')} aria-label={x.account}><span aria-hidden="true">●</span><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.8" /><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" /></svg><b>{x.account}</b></a>
  return <button type="button" className="lang-btn pf-acct" onClick={() => login()}>{x.signIn}</button>
}
