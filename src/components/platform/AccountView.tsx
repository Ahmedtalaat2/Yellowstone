'use client'
import { useEffect, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { formatPrice, mediaUrl } from '@/lib/fmt'
import { useMember } from './MemberProvider'

type Any = Record<string, any>

/** حسابي: favourites, saved searches, how often to e-mail, name/phone, sign out, delete account. */
export function AccountView({ unsubscribed }: { unsubscribed?: boolean }) {
  const lang = useLang()
  const x = tp2(lang).acct
  const { member, setMember, login, logout, toggleFav } = useMember()
  const [favs, setFavs] = useState<Any[]>([])
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [msg, setMsg] = useState('')
  const [sure, setSure] = useState(false)

  useEffect(() => { if (member) setName(member.name || '') }, [member])
  useEffect(() => {
    if (!member) return
    const load = async (col: string, list: number[]) => {
      if (!list.length) return []
      const sp = new URLSearchParams({ depth: '1', limit: '50', locale: lang })
      list.forEach((id, i) => sp.set(`where[id][in][${i}]`, String(id)))
      const r = await fetch(`/api/${col}?${sp}`).then((r) => r.json()).catch(() => ({ docs: [] }))
      return (r.docs || []).map((d: Any) => ({ ...d, _col: col }))
    }
    Promise.all([load('properties', member.favProperties), load('projects', member.favProjects)]).then(([a, b]) => setFavs([...a, ...b]))
  }, [member, lang])

  const prefs = async (data: Any) => {
    const r = await fetch('/api/members/prefs', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    if (r.ok) { setMember((await r.json()).member); setMsg(x.saved); setTimeout(() => setMsg(''), 2500) }
  }

  if (member === undefined) return <p className="muted">…</p>
  if (!member) return (
    <div className="empty">
      <p style={{ fontSize: 18, color: '#111', marginBottom: 10 }}>{x.title}</p>
      <p className="muted" style={{ marginBottom: 16 }}>{x.sub}</p>
      <button type="button" className="btn btn-dark" onClick={() => login()}>{x.signIn}</button>
    </div>
  )

  return (
    <div className="pf-account">
      {unsubscribed && <p className="pf-sold" role="status">{x.unsubscribed}</p>}
      <h1 className="h2">{x.hello(member.name)}</h1>
      <p className="muted" dir="ltr" style={{ textAlign: 'start' }}>{member.email}</p>

      <section className="pf-sec">
        <h2 className="h3">{x.favs}</h2>
        {favs.length ? (
          <div className="pf-strip">
            {favs.map((d) => (
              <div key={`${d._col}-${d.id}`} className="pf-mini">
                <a href={lp(lang, `/${d._col}/${d.slug}`)}>
                  {mediaUrl(d.heroImage, 'card') ? <img src={mediaUrl(d.heroImage, 'card')} alt="" /> : <span className="ph" />}
                  <b>{d.title}</b>
                  <small>{formatPrice(d._col === 'projects' ? d.startingPrice : d.price, lang)}</small>
                </a>
                <button type="button" onClick={() => toggleFav(d._col === 'projects' ? 'project' : 'property', d.id, false).then(() => setFavs((f) => f.filter((q) => !(q._col === d._col && q.id === d.id))))}>{tp2(lang).compare.remove}</button>
              </div>
            ))}
          </div>
        ) : <p className="muted">{x.noFavs}</p>}
      </section>

      <section className="pf-sec">
        <h2 className="h3">{x.searches}</h2>
        {member.savedSearches.length ? (
          <ul className="pf-searches">
            {member.savedSearches.map((s) => (
              <li key={s.id}><a href={lp(lang, `/properties?${s.query}`)}>{s.label || s.query}</a> <button type="button" onClick={() => prefs({ removeSearch: s.id })}>{tp2(lang).compare.remove}</button></li>
            ))}
          </ul>
        ) : <p className="muted">{x.noSearches}</p>}
      </section>

      <section className="pf-sec pf-prefs">
        <h2 className="h3">{x.emails}</h2>
        <div className="pf-chips" role="radiogroup" aria-label={x.emails}>
          {Object.entries(x.freq).map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={member.emailFrequency === k} className={`chip${member.emailFrequency === k ? ' on' : ''}`} onClick={() => prefs({ emailFrequency: k })}>{l}</button>
          ))}
        </div>
        <form className="pf-row" onSubmit={(e) => { e.preventDefault(); prefs({ name, phone: phone || undefined }) }}>
          <label className="pf-field"><span>{x.name}</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
          <label className="pf-field"><span>{x.phone}</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" /></label>
          <button className="btn btn-dark" type="submit">{x.save}</button>
        </form>
        {msg && <p className="pf-saved" role="status">{msg}</p>}
      </section>

      <section className="pf-sec pf-danger">
        <button type="button" className="btn btn-outline" onClick={() => logout().then(() => (location.href = lp(lang, '/')))}>{x.logout}</button>
        {sure ? (
          <span className="pf-sure">{x.delSure} <button type="button" className="danger" onClick={async () => { await fetch('/api/members/delete', { method: 'POST', credentials: 'include' }); setMember(null); location.href = lp(lang, '/') }}>{x.delYes}</button> <button type="button" onClick={() => setSure(false)}>{x.no}</button></span>
        ) : <button type="button" className="pf-link-danger" onClick={() => setSure(true)}>{x.del}</button>}
      </section>
    </div>
  )
}
