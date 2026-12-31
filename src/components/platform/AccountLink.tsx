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

export const IcOut = () => <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4M15.5 16l4-4-4-4M19.5 12H9.5" /></svg>

/** The same in the phone menu, where the header bar keeps only the flag, the bell and the menu button (Ahmed 2026-12-31). */
export function AccountRow({ onGo }: { onGo: () => void }) {
  const lang = useLang()
  const x = tp2(lang).acct
  const { member, login, logout } = useMember()
  const icon = <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="3.8" /><path d="M4.8 20a7.2 7.2 0 0 1 14.4 0" /></svg>
  if (member) return (
    <div className="mobile-acct">
      <a href={lp(lang, '/account')} onClick={onGo}>{icon}{x.account}</a>
      <button type="button" onClick={() => logout().then(() => (location.href = lp(lang, '/')))}><IcOut />{x.logout}</button>
    </div>
  )
  return <button type="button" className="mobile-acct" onClick={() => { onGo(); login() }}>{icon}{x.signIn}</button>
}
