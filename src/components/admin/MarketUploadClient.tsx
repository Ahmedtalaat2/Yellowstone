'use client'
import React, { useEffect, useState } from 'react'
import { useT } from './useT'
import { DldAggregator, type MarketRowIn } from '../../lib/dldAggregate'

/**
 * «أرقام السوق»: the manager uploads the official CSV downloaded from Dubai Land Department open data
 * (sales transactions or Ejari rent contracts). The file is read and summed up IN THE BROWSER
 * (one row per area × month × sale/rent: count, median price, median AED/sqft, total), and only
 * those small rows are sent to /api/market-stats/import. The raw file never leaves the computer.
 */

type Status = { lang?: 'ar' | 'en'; file: string; read: number; used: number; kind?: string; months: string[]; areas: number; saved?: number; skipped?: number; error?: string }

/** Splits one CSV line (quotes and "" escapes handled). */
function splitCsv(line: string, sep: string): string[] {
  const out: string[] = []
  let cur = '', q = false
  for (let i = 0; i < line.length; i++) {
    const c = line[i]
    if (q) { if (c === '"') { if (line[i + 1] === '"') { cur += '"'; i++ } else q = false } else cur += c }
    else if (c === '"') q = true
    else if (c === sep) { out.push(cur); cur = '' }
    else cur += c
  }
  out.push(cur)
  return out.map((s) => s.trim())
}

async function readFile(file: File, onProgress: (s: Status) => void): Promise<{ rows: MarketRowIn[]; st: Status }> {
  const st: Status = { file: file.name, read: 0, used: 0, months: [], areas: 0 }
  const agg = new DldAggregator('DLD')
  const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader()
  let buf = '', heads = false, sep = ','
  const sample: string[][] = [] // first rows held back until the date order is known
  let decided = false
  const decide = () => { agg.guessDateOrder(sample); decided = true; sample.splice(0).forEach((c) => agg.add(c)) }
  const line = (l: string) => {
    if (!l.trim()) return
    if (!heads) {
      sep = (l.match(/;/g) || []).length > (l.match(/,/g) || []).length ? ';' : ','
      if (!agg.setHeads(splitCsv(l.replace(/^\uFEFF/, ''), sep))) throw new Error('missing-columns')
      heads = true
      st.kind = agg.kind
      return
    }
    const c = splitCsv(l, sep)
    if (!decided) { sample.push(c); if (sample.length >= 2000) decide() } else agg.add(c)
  }
  let last = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (value) buf += value
    let i: number
    while ((i = buf.indexOf('\n')) >= 0) {
      let chunk = buf.slice(0, i)
      // a line break inside quotes: keep the quoted text together
      if ((chunk.match(/"/g) || []).length % 2) { const j = buf.indexOf('\n', i + 1); if (j < 0 && !done) break; chunk = buf.slice(0, j < 0 ? buf.length : j); buf = buf.slice(j < 0 ? buf.length : j + 1) } else buf = buf.slice(i + 1)
      line(chunk.replace(/\r$/, ''))
    }
    if (agg.read - last > 20000) { last = agg.read; onProgress({ ...st, read: agg.read, used: agg.used }) }
    if (done) { if (buf) line(buf); break }
  }
  if (!decided) decide()
  const rows = agg.rows()
  st.read = agg.read; st.used = agg.used
  st.months = [...new Set(rows.map((r) => r.month))].sort()
  st.areas = new Set(rows.map((r) => r.areaName.toLowerCase())).size
  return { rows, st }
}

export function MarketUploadClient() {
  const { T } = useT()
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState<Status[]>([])
  const [have, setHave] = useState<{ month: string; kind: string; n: number }[]>([])
  const [pulse, setPulse] = useState<{ linked: boolean; status?: string | null }>({ linked: false })
  const [syncing, setSyncing] = useState(false)
  const loadPulse = () =>
    fetch('/api/globals/site-settings?depth=0', { credentials: 'include' }).then((r) => r.json())
      .then((d) => setPulse({ linked: Boolean(d.dldApiKey && d.dldApiSecret), status: d.dldSyncStatus })).catch(() => {})
  useEffect(() => { loadPulse() }, [])
  const syncNow = async () => {
    setSyncing(true)
    await fetch('/api/market-stats/sync', { method: 'POST', credentials: 'include' }).catch(() => {})
    setSyncing(false)
    loadPulse(); loadHave()
  }

  const loadHave = () =>
    fetch('/api/market-stats?limit=0&depth=0&pagination=false&select[month]=true&select[kind]=true&select[count]=true', { credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        const m = new Map<string, number>()
        for (const x of d.docs || []) m.set(`${x.month}|${x.kind}`, (m.get(`${x.month}|${x.kind}`) || 0) + (x.count || 0))
        setHave([...m.entries()].map(([k, n]) => ({ month: k.split('|')[0], kind: k.split('|')[1], n })).sort((a, b) => (a.month < b.month ? 1 : -1)))
      })
      .catch(() => {})
  useEffect(() => { loadHave() }, [])

  const onFiles = async (files: FileList | null, lang: 'ar' | 'en') => {
    if (!files?.length) return
    setBusy(true)
    for (const f of Array.from(files)) {
      try {
        const { rows, st } = await readFile(f, (s) => setLog((l) => [...l.filter((x) => x.file !== f.name), s]))
        // the area names tell the file's language: stop if it went in the wrong box
        const ar = rows.filter((r) => /[\u0600-\u06ff]/.test(r.areaName)).length
        if (rows.length && (lang === 'ar' ? ar < rows.length / 2 : ar > rows.length / 2)) throw new Error(lang === 'ar' ? 'wrong-en' : 'wrong-ar')
        let saved = 0, skipped = 0
        for (let i = 0; i < rows.length; i += 4000) {
          const r = await fetch('/api/market-stats/import', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rows: rows.slice(i, i + 4000).map((x) => ({ ...x, nameLang: lang })) }) })
          const d = await r.json().catch(() => ({}))
          if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`)
          saved += d.saved || 0; skipped += d.skipped || 0
        }
        setLog((l) => [...l.filter((x) => x.file !== f.name), { ...st, saved, skipped }])
      } catch (e) {
        const msg = String((e as Error).message || e)
        setLog((l) => [...l.filter((x) => x.file !== f.name), { file: f.name, read: 0, used: 0, months: [], areas: 0, error: msg === 'wrong-en' ? T('ده ملف إنجليزي، ارفعه في خانة الملف الإنجليزي.') : msg === 'wrong-ar' ? T('ده ملف عربي، ارفعه في خانة الملف العربي.') : msg === 'missing-columns' ? T('الملف ده مش ملف صفقات أو إيجارات من دائرة الأراضي (مش لاقي أعمدة التاريخ والمبلغ والمنطقة).') : msg }])
      }
    }
    setBusy(false)
    loadHave()
  }

  return (
    <div className="mk-up">
      <h1>{T('أرقام السوق')}</h1>
      <p className="mk-sub">{T('ارفع ملف الصفقات أو عقود الإيجار من موقع دائرة الأراضي والأملاك. الموقع بيحسب المتوسطات لكل منطقة وكل شهر، وصفحة تحليل السوق بتتحدّث على طول.')}</p>
      <div className={`mk-pulse${pulse.linked ? ' on' : ''}`}>
        <div>
          <b>{T('التحديث الأوتوماتيك (Dubai Pulse)')}</b>
          <span>{pulse.linked ? (pulse.status || T('مربوط، أول تحديث خلال دقايق.')) : T('مش مربوط لسه. لما يوصلك المفتاح من Dubai Pulse الصقه في إعدادات الموقع ← السوشيال والتتبع.')}</span>
        </div>
        {pulse.linked
          ? <button type="button" className="btn btn--style-secondary" disabled={syncing} onClick={syncNow}>{syncing ? T('جاري التحديث…') : T('تحديث الآن')}</button>
          : <a className="btn btn--style-secondary" href="/admin/globals/site-settings">{T('إعدادات الموقع')}</a>}
      </div>
      <h2>{T('أو ارفع ملف بنفسك')}</h2>
      <ol className="mk-steps">
        <li>{T('افتح')} <a href="https://dubailand.gov.ae/en/open-data/real-estate-data/" target="_blank" rel="noreferrer">dubailand.gov.ae → Open Data</a></li>
        <li>{T('اختار Transactions (للبيع) أو Rents (للإيجار)، وحدد الفترة، ودوس Download CSV.')}</li>
        <li>{T('نزّل نفس الملف مرتين، مرة من الموقع بالعربي ومرة بالإنجليزي (نفس التواريخ)، وارفع كل واحد في خانته. أسماء المناطق بتظهر على الموقع بلغة الصفحة، والأرقام مش بتتكرر.')}</li>
      </ol>
      <div className="mk-drops">
        {(['ar', 'en'] as const).map((lg) => (
          <label key={lg} className={`mk-drop${busy ? ' busy' : ''}`}>
            <input type="file" accept=".csv,text/csv" multiple disabled={busy} onChange={(e) => { onFiles(e.target.files, lg); e.target.value = '' }} />
            <b>{busy ? T('جاري القراءة والحفظ…') : lg === 'ar' ? T('الملف العربي') : T('الملف الإنجليزي')}</b>
            <span>{lg === 'ar' ? T('أسماء المناطق بالعربي، للموقع العربي.') : T('أسماء المناطق بالإنجليزي، للموقع الإنجليزي.')}</span>
          </label>
        ))}
      </div>
      <p className="mk-sub">{T('الملف بيتقرا على جهازك، والأرقام المجمّعة بس هي اللي بتتحفظ.')}</p>
      {log.map((s) => (
        <div key={s.file} className={`mk-res${s.error ? ' err' : ''}`}>
          <b>{s.file}</b>
          {s.error ? <span>{s.error}</span> : (
            <span>
              {s.kind === 'rent' ? T('إيجارات') : T('مبيعات')} · {T('صفوف')} {s.read.toLocaleString('en-US')} · {T('مستخدمة')} {s.used.toLocaleString('en-US')}
              {s.months.length ? ` · ${s.months[0]} → ${s.months[s.months.length - 1]} · ${s.areas} ${T('منطقة')}` : ''}
              {s.saved != null ? ` · ${T('اتحفظ')} ${s.saved}` : ` · ${T('جاري…')}`}
            </span>
          )}
        </div>
      ))}
      <h2>{T('الشهور الموجودة')}</h2>
      {have.length ? (
        <table className="mk-have"><tbody>
          {have.map((h) => <tr key={`${h.month}${h.kind}`}><td>{h.month}</td><td>{h.kind === 'rent' ? T('إيجارات') : T('مبيعات')}</td><td>{h.n.toLocaleString('en-US')} {T('صفقة')}</td></tr>)}
        </tbody></table>
      ) : <p className="mk-sub">{T('لسه مفيش أرقام.')}</p>}
    </div>
  )
}
