'use client'
import { useCallback, useEffect, useState } from 'react'
import { useLang } from '../site/LangProvider'
import { lp } from '@/lib/i18n'
import { tp2 } from '@/lib/i18n-platform'
import { formatPrice } from '@/lib/fmt'
import { IcOut } from './AccountLink'
import { useMember } from './MemberProvider'
import { Change, fmtNum } from './MarketBits'
import { AreaChart, monthLabel } from './MarketCharts'

type Ref = { id: number; name: string; slug: string } | null
type Market = { avgSqft: number | null; mom: number | null; yoy: number | null; count: number; months: string[]; values: (number | null)[] } | null
type Dash = {
  projects: { id: number; title: string; slug: string; img: string; price: number | null; status: string | null; pct: number | null; handover: string | null; area: Ref; developer: Ref; prices: { date: string; price: number }[] }[]
  units: { id: number; title: string; slug: string; img: string; price: number | null; purpose: string; beds: number | null; size: number | null; area: Ref; availability: string }[]
  areas: { id: number; name: string; slug: string; img: string; market: Market }[]
  devs: { id: number; name: string; slug: string; logo: string; ready: number; offplan: number; upcoming: number }[]
  updates: { key: string; type: string; title: string; href: string; date: string; before?: number | null; after?: number | null; pct?: number | null }[]
  missing: ('name' | 'phone')[]
}

const STATUS: Record<string, [string, string]> = { ready: ['جاهز', 'Ready'], offplan: ['تحت الإنشاء', 'Off-plan'], upcoming: ['تحت التخطيط', 'Planned'] }

/** حسابي: a live dashboard of everything the client liked or follows, so an account is worth having. */
export function AccountView({ unsubscribed }: { unsubscribed?: boolean }) {
  const lang = useLang()
  const en = lang === 'en'
  const T = (ar: string, e: string) => (en ? e : ar)
  const x = tp2(lang).acct
  const { member, setMember, login, logout, toggleFav, follow } = useMember()
  const [d, setD] = useState<Dash | null>(null)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [msg, setMsg] = useState('')
  const [sure, setSure] = useState(false)
  const [hour, setHour] = useState<number | null>(null)

  useEffect(() => { setHour(new Date().getHours()) }, [])
  useEffect(() => { if (member) { setName(member.name || ''); setPhone(member.phone || '') } }, [member?.id]) // eslint-disable-line react-hooks/exhaustive-deps
  const load = useCallback(() => {
    fetch(`/api/members/dashboard?lang=${lang}`, { credentials: 'include', cache: 'no-store' }).then((r) => (r.ok ? r.json() : null)).then(setD).catch(() => {})
  }, [lang])
  useEffect(() => { if (member) load() }, [member?.id, member?.favProjects.length, member?.favProperties.length, member?.followAreas.length, member?.followDevs.length, load]) // eslint-disable-line react-hooks/exhaustive-deps

  const prefs = async (data: Record<string, unknown>) => {
    const r = await fetch('/api/members/prefs', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })
    if (r.ok) { setMember((await r.json()).member); setMsg(x.saved); setTimeout(() => setMsg(''), 2500) }
  }

  if (member === undefined) return <p className="muted">…</p>
  if (!member) return (
    <div className="acc-join">
      <h1 className="h2">{T('حسابك في جسركس', 'Your Jisrix account')}</h1>
      <p>{T('احفظ المشاريع والوحدات، وتابع المناطق والمطوّرين، وهنوريك كل تغيّر في الأسعار والإنجاز والوحدات الجديدة أول بأول.', 'Save projects and units, follow areas and developers, and see every price change, progress update and new unit as it happens.')}</p>
      <ul>
        <li>{T('تنبيه لما سعر حاجة عاجباك يتغيّر', 'An alert when a price you like changes')}</li>
        <li>{T('مقارنة جاهزة بين المشاريع اللي حفظتها', 'A ready comparison of the projects you saved')}</li>
        <li>{T('أرقام السوق الرسمية للمناطق اللي بتتابعها', 'Official market figures for the areas you follow')}</li>
      </ul>
      <button type="button" className="btn btn-gold" onClick={() => login()}>{T('اعمل حسابك بالإيميل', 'Sign up with your e-mail')}</button>
    </div>
  )

  const greet = hour == null ? x.hello(member.name) : `${hour < 12 ? T('صباح الخير', 'Good morning') : T('مساء الخير', 'Good evening')}${member.name ? `، ${member.name.split(' ')[0]}` : ''}`.replace('،', en ? ',' : '،')
  const missing = (d?.missing || []).filter((f) => (f === 'name' ? !member.name : !member.phone))
  const fresh = (d?.updates || []).filter((u) => !member.notifSeenAt || u.date > member.notifSeenAt).length
  const nothing = d && !d.projects.length && !d.units.length && !d.areas.length && !d.devs.length
  const cmp = (d?.projects || []).slice(0, 4)
  const line = (u: Dash['updates'][number]) =>
    u.type === 'price' ? `${T('السعر اتغيّر', 'Price changed')}: ${formatPrice(u.before ?? null, lang)} ← ${formatPrice(u.after ?? null, lang)}`
      : u.type === 'project' ? `${T('المشروع اتحدّث', 'Project updated')}${u.pct != null ? ` · ${T('الإنجاز', 'completion')} ${u.pct}%` : ''}`
        : u.type === 'newUnit' ? `${T('وحدة جديدة', 'New unit')}${u.after ? ` · ${formatPrice(u.after, lang)}` : ''}`
          : `${T('مشروع جديد', 'New project')}${u.after ? ` · ${formatPrice(u.after, lang)}` : ''}`

  return (
    <div className="pf-account acc">
      {unsubscribed && <p className="pf-sold" role="status">{x.unsubscribed}</p>}
      <header className="acc-head">
        <div>
          <h1 className="h2">{greet}</h1>
          <p>{T('ده ملخص كل اللي بتتابعه، وبيتحدّث لوحده كل ما يحصل جديد.', 'Everything you follow in one place, updated on its own.')}</p>
        </div>
        <div className="acc-me">
          <span className="acc-mail" dir="ltr">{member.email}</span>
          <button type="button" className="acc-out" onClick={() => logout().then(() => (location.href = lp(lang, '/')))}><IcOut />{x.logout}</button>
        </div>
      </header>

      {missing.length > 0 && (
        <form id="profile" className="acc-profile" onSubmit={(e) => { e.preventDefault(); prefs({ name, phone }) }}>
          <div>
            <b>{T('كمّل بياناتك', 'Complete your details')}</b>
            <small>{T('عشان مستشارنا يقدر يساعدك أسرع ويبعتلك الأنسب ليك.', 'So our advisor can help you faster with what suits you.')}</small>
          </div>
          {missing.includes('name') && <label className="pf-field"><span>{x.name}</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required /></label>}
          {missing.includes('phone') && <label className="pf-field"><span>{T('رقم الموبايل', 'Phone number')}</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" required /></label>}
          <button className="btn btn-gold" type="submit">{x.save}</button>
        </form>
      )}

      <div className="acc-stats">
        <div><b>{member.favProjects.length}</b><small>{T('مشاريع محفوظة', 'Saved projects')}</small></div>
        <div><b>{member.favProperties.length}</b><small>{T('وحدات محفوظة', 'Saved units')}</small></div>
        <div><b>{member.followAreas.length}</b><small>{T('مناطق بتتابعها', 'Areas followed')}</small></div>
        <div><b>{member.followDevs.length}</b><small>{T('مطوّرين بتتابعهم', 'Developers followed')}</small></div>
        <div className={fresh ? 'hot' : ''}><b>{fresh}</b><small>{T('تحديثات جديدة', 'New updates')}</small></div>
      </div>

      {!d ? <p className="muted">…</p> : nothing ? (
        <section className="pf-sec acc-empty">
          <h2 className="h3">{T('ابدأ تابع اللي يهمك', 'Start following what matters to you')}</h2>
          <p>{T('اعمل ❤️ لأي مشروع أو وحدة، أو دوس "تابع" في صفحة منطقة أو مطوّر، وهيظهر هنا بأرقامه وتحديثاته.', 'Tap ❤️ on any project or unit, or "Follow" on an area or developer page, and it shows here with live figures.')}</p>
          <div className="acc-links">
            <a className="btn btn-gold" href={lp(lang, '/projects')}>{T('تصفّح المشاريع', 'Browse projects')}</a>
            <a className="btn btn-outline" href={lp(lang, '/areas')}>{T('المناطق', 'Areas')}</a>
            <a className="btn btn-outline" href={lp(lang, '/developers')}>{T('المطوّرين', 'Developers')}</a>
          </div>
        </section>
      ) : (
        <>
          {d.updates.length > 0 && (
            <section className="pf-sec">
              <h2 className="h3">{T('آخر التحديثات', 'Latest updates')}</h2>
              <ul className="acc-updates">
                {d.updates.slice(0, 6).map((u) => (
                  <li key={u.key} className={!member.notifSeenAt || u.date > member.notifSeenAt ? 'new' : ''}>
                    <a href={lp(lang, u.href)}><b>{u.title}</b><small>{line(u)}</small></a>
                    <time dir="ltr">{new Date(u.date).toLocaleDateString(en ? 'en-GB' : 'ar-EG', { day: 'numeric', month: 'short' })}</time>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {d.projects.length > 0 && (
            <section className="pf-sec">
              <h2 className="h3">{T('مشاريعك المحفوظة', 'Your saved projects')}</h2>
              <div className="acc-grid">
                {d.projects.map((p) => (
                  <article key={p.id} className="acc-card">
                    <a href={lp(lang, `/projects/${p.slug}`)} className="acc-img">{p.img ? <img src={p.img} alt="" loading="lazy" /> : <span className="ph" />}{p.status && <em>{STATUS[p.status]?.[en ? 1 : 0] || p.status}</em>}</a>
                    <div className="acc-body">
                      <a href={lp(lang, `/projects/${p.slug}`)}><b>{p.title}</b></a>
                      <small>{[p.area?.name, p.developer?.name].filter(Boolean).join(' · ')}</small>
                      <strong>{formatPrice(p.price, lang)}</strong>
                      {p.pct != null && <div className="acc-pct"><span>{T('الإنجاز', 'Completion')}</span><i><b style={{ width: `${p.pct}%` }} /></i><em dir="ltr">{p.pct}%</em></div>}
                      {p.prices.length > 1 && <AreaChart h={56} title={p.title} points={p.prices.map((h) => ({ label: new Date(h.date).toLocaleDateString(en ? 'en-GB' : 'ar-EG', { month: 'short', year: '2-digit' }), value: h.price }))} />}
                      <button type="button" className="acc-x" onClick={() => toggleFav('project', p.id, false)}>{tp2(lang).compare.remove}</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {cmp.length > 1 && (
            <section className="pf-sec">
              <h2 className="h3">{T('قارن مشاريعك', 'Compare your projects')}</h2>
              <div className="acc-cmp" style={{ '--n': cmp.length } as React.CSSProperties}>
                <div className="acc-cmp-row head"><span />{cmp.map((p) => <a key={p.id} href={lp(lang, `/projects/${p.slug}`)}>{p.title}</a>)}</div>
                {([
                  [T('السعر يبدأ من', 'Price from'), (p: Dash['projects'][number]) => formatPrice(p.price, lang)],
                  [T('الحالة', 'Status'), (p: Dash['projects'][number]) => (p.status ? STATUS[p.status]?.[en ? 1 : 0] || p.status : '—')],
                  [T('التسليم', 'Handover'), (p: Dash['projects'][number]) => p.handover || '—'],
                  [T('الإنجاز', 'Completion'), (p: Dash['projects'][number]) => (p.pct != null ? `${p.pct}%` : '—')],
                  [T('المنطقة', 'Area'), (p: Dash['projects'][number]) => p.area?.name || '—'],
                  [T('المطوّر', 'Developer'), (p: Dash['projects'][number]) => p.developer?.name || '—'],
                ] as [string, (p: Dash['projects'][number]) => string][]).map(([label, f]) => (
                  <div key={label} className="acc-cmp-row"><span>{label}</span>{cmp.map((p) => <b key={p.id}>{f(p)}</b>)}</div>
                ))}
              </div>
            </section>
          )}

          {d.units.length > 0 && (
            <section className="pf-sec">
              <h2 className="h3">{T('وحداتك المحفوظة', 'Your saved units')}</h2>
              <div className="acc-grid">
                {d.units.map((u) => (
                  <article key={u.id} className="acc-card">
                    <a href={lp(lang, `/properties/${u.slug}`)} className="acc-img">{u.img ? <img src={u.img} alt="" loading="lazy" /> : <span className="ph" />}<em>{u.purpose === 'rent' ? T('للإيجار', 'For rent') : T('للبيع', 'For sale')}</em></a>
                    <div className="acc-body">
                      <a href={lp(lang, `/properties/${u.slug}`)}><b>{u.title}</b></a>
                      <small>{[u.area?.name, u.beds != null ? `${u.beds} ${T('غرف', 'beds')}` : '', u.size ? `${fmtNum(u.size)} ${T('قدم²', 'sqft')}` : ''].filter(Boolean).join(' · ')}</small>
                      <strong>{formatPrice(u.price, lang)}</strong>
                      {u.availability !== 'available' && <small className="acc-sold">{T('مش متاحة دلوقتي', 'No longer available')}</small>}
                      <button type="button" className="acc-x" onClick={() => toggleFav('property', u.id, false)}>{tp2(lang).compare.remove}</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {d.areas.length > 0 && (
            <section className="pf-sec">
              <h2 className="h3">{T('مناطق بتتابعها', 'Areas you follow')}</h2>
              <div className="acc-grid">
                {d.areas.map((a) => (
                  <article key={a.id} className="acc-card acc-area">
                    <div className="acc-body">
                      <a href={lp(lang, `/areas/${a.slug}`)}><b>{a.name}</b></a>
                      {a.market ? (
                        <>
                          <small>{T('متوسط سعر القدم (بيع)', 'Avg AED / sqft (sale)')}</small>
                          <strong dir="ltr">{fmtNum(a.market.avgSqft)}</strong>
                          <div className="mk-tile-row"><Change v={a.market.mom} /> <small>{T('عن الشهر اللي فات', 'vs last month')}</small></div>
                          <AreaChart h={70} title={a.name} points={a.market.months.map((m, i) => ({ label: monthLabel(m, lang), value: a.market!.values[i] }))} />
                        </>
                      ) : <small>{T('لسه مفيش أرقام سوق للمنطقة دي.', 'No market figures for this area yet.')}</small>}
                      <button type="button" className="acc-x" onClick={() => follow('area', a.id, false)}>{T('إلغاء المتابعة', 'Unfollow')}</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}

          {d.devs.length > 0 && (
            <section className="pf-sec">
              <h2 className="h3">{T('مطوّرين بتتابعهم', 'Developers you follow')}</h2>
              <div className="acc-grid">
                {d.devs.map((v) => (
                  <article key={v.id} className="acc-card acc-dev">
                    <div className="acc-body">
                      <a href={lp(lang, `/developers/${v.slug}`)} className="acc-dev-head">{v.logo ? <img src={v.logo} alt="" /> : null}<b>{v.name}</b></a>
                      <div className="acc-dev-n">
                        <span><b>{v.ready}</b>{T('مسلّمة', 'Delivered')}</span>
                        <span><b>{v.offplan}</b>{T('تحت الإنشاء', 'Building')}</span>
                        <span><b>{v.upcoming}</b>{T('تحت التخطيط', 'Planned')}</span>
                      </div>
                      <button type="button" className="acc-x" onClick={() => follow('developer', v.id, false)}>{T('إلغاء المتابعة', 'Unfollow')}</button>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          )}
        </>
      )}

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
        <h2 className="h3">{T('بياناتك والرسائل', 'Your details and e-mails')}</h2>
        <div className="pf-chips" role="radiogroup" aria-label={x.emails}>
          {Object.entries(x.freq).map(([k, l]) => (
            <button key={k} type="button" role="radio" aria-checked={member.emailFrequency === k} className={`chip${member.emailFrequency === k ? ' on' : ''}`} onClick={() => prefs({ emailFrequency: k })}>{l}</button>
          ))}
        </div>
        <form className="pf-row" onSubmit={(e) => { e.preventDefault(); prefs({ name, phone }) }}>
          <label className="pf-field"><span>{x.name}</span><input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /></label>
          <label className="pf-field"><span>{T('رقم الموبايل', 'Phone number')}</span><input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" dir="ltr" /></label>
          <button className="btn btn-dark" type="submit">{x.save}</button>
        </form>
        {msg && <p className="pf-saved" role="status">{msg}</p>}
      </section>

      <section className="pf-sec pf-danger">
        {sure ? (
          <span className="pf-sure">{x.delSure} <button type="button" className="danger" onClick={async () => { await fetch('/api/members/delete', { method: 'POST', credentials: 'include' }); setMember(null); location.href = lp(lang, '/') }}>{x.delYes}</button> <button type="button" onClick={() => setSure(false)}>{x.no}</button></span>
        ) : <button type="button" className="pf-link-danger" onClick={() => setSure(true)}>{x.del}</button>}
      </section>
    </div>
  )
}
