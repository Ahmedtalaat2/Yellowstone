'use client'
import React, { useEffect, useState } from 'react'
import { useT } from './useT'
import { DldAggregator } from '../../lib/dldAggregate'
import { detectDataset, listReader, StockCounter, type Dataset, type ListRow } from '../../lib/dldDatasets'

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

type Payload = { endpoint: string; batches: unknown[][]; extra: Record<string, unknown>; names: string[] }

const KIND_LABEL: Record<string, string> = { sale: 'مبيعات', rent: 'إيجارات', valuation: 'تقييمات', project: 'مشاريع', broker: 'وسطاء', developer: 'مطوّرين', land: 'أراضي', building: 'مباني', unit: 'وحدات' }

/** Reads any DLD open-data CSV: works out which file it is from the header, then sums it up or lists it. */
async function readFile(file: File, onProgress: (s: Status) => void): Promise<{ out: Payload; st: Status }> {
  const st: Status = { file: file.name, read: 0, used: 0, months: [], areas: 0 }
  const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader()
  let buf = '', sep = ','
  let set = null as Dataset | null
  let agg = null as DldAggregator | null
  let list = null as ReturnType<typeof listReader> | null
  let stock = null as StockCounter | null
  const listed: ListRow[] = []
  let readN = 0
  const sample: string[][] = [] // sales / rents: first rows held back until the date order is known
  let decided = false
  const decide = () => { if (!agg) return; agg.guessDateOrder(sample); decided = true; sample.splice(0).forEach((c) => agg!.add(c)) }
  const line = (l: string) => {
    if (!l.trim()) return
    if (!set) {
      sep = (l.match(/;/g) || []).length > (l.match(/,/g) || []).length ? ';' : ','
      const heads = splitCsv(l.replace(/^\uFEFF/, ''), sep)
      set = detectDataset(heads)
      st.kind = set
      if (set === 'sale' || set === 'rent' || set === 'valuation') { agg = new DldAggregator('DLD'); if (!agg.setHeads(heads)) throw new Error('missing-columns') }
      else if (set === 'project' || set === 'broker' || set === 'developer') { list = listReader(set, heads); if (!list.ok) throw new Error('missing-columns') }
      else { stock = new StockCounter(set, heads); if (!stock.ok) throw new Error('missing-columns') }
      return
    }
    const c = splitCsv(l, sep)
    readN++
    if (agg) { if (!decided) { sample.push(c); if (sample.length >= 2000) decide() } else agg.add(c) }
    else if (list) { const r = list.read(c); if (r) listed.push(r) }
    else if (stock) stock.add(c)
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
    if (readN - last > 20000) { last = readN; onProgress({ ...st, read: readN }) }
    if (done) { if (buf) line(buf); break }
  }
  st.read = readN
  const batch = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))
  if (agg) {
    if (!decided) decide()
    const rows = agg.rows()
    st.used = agg.used
    st.months = [...new Set(rows.map((r) => r.month))].sort()
    st.areas = new Set(rows.map((r) => r.areaName.toLowerCase())).size
    return { out: { endpoint: '/api/market-stats/import', batches: batch(rows, 4000), extra: {}, names: rows.map((r) => r.areaName) }, st }
  }
  if (stock) {
    const rows = stock.rows()
    st.used = stock.used; st.areas = rows.length
    return { out: { endpoint: '/api/market-stock/import', batches: batch(rows, 2000), extra: { kind: set }, names: rows.map((r) => r.areaName) }, st }
  }
  st.used = listed.length
  return { out: { endpoint: '/api/dld-records/import', batches: batch(listed, 500), extra: { dataset: set }, names: listed.map((r) => r.name) }, st }
}

export function MarketUploadClient() {
  const { T } = useT()
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState<Status[]>([])
  const [have, setHave] = useState<{ month: string; kind: string; n: number }[]>([])
  const [lists, setLists] = useState<{ kind: string; n: number }[]>([])
  const loadLists = async () => {
    const one = async (url: string) => (await fetch(url, { credentials: 'include' }).then((r) => r.json()).catch(() => ({}))).totalDocs || 0
    const out: { kind: string; n: number }[] = []
    for (const k of ['project', 'broker', 'developer']) out.push({ kind: k, n: await one(`/api/dld-records?limit=1&depth=0&where[dataset][equals]=${k}`) })
    for (const k of ['land', 'building', 'unit']) {
      const d = await fetch(`/api/market-stock?limit=0&pagination=false&depth=0&where[kind][equals]=${k}&select[count]=true`, { credentials: 'include' }).then((r) => r.json()).catch(() => ({}))
      out.push({ kind: k, n: (d.docs || []).reduce((t: number, x: { count?: number }) => t + (x.count || 0), 0) })
    }
    setLists(out.filter((x) => x.n > 0))
  }
  useEffect(() => { loadLists() }, [])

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
        const { out, st } = await readFile(f, (s) => setLog((l) => [...l.filter((x) => x.file !== f.name), s]))
        // the names tell the file's language: stop if it went in the wrong box
        const ar = out.names.filter((n) => /[\u0600-\u06ff]/.test(n)).length
        if (out.names.length && (lang === 'ar' ? ar < out.names.length / 2 : ar > out.names.length / 2)) throw new Error(lang === 'ar' ? 'wrong-en' : 'wrong-ar')
        let saved = 0, skipped = 0
        for (const rows of out.batches) {
          const body = out.endpoint === '/api/market-stats/import' ? { rows: (rows as Record<string, unknown>[]).map((x) => ({ ...x, nameLang: lang })) } : { ...out.extra, lang, rows }
          const r = await fetch(out.endpoint, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          const d = await r.json().catch(() => ({}))
          if (!r.ok) throw new Error(d.error || `HTTP ${r.status}`)
          saved += d.saved || 0; skipped += d.skipped || 0
        }
        setLog((l) => [...l.filter((x) => x.file !== f.name), { ...st, saved, skipped }])
      } catch (e) {
        const msg = String((e as Error).message || e)
        setLog((l) => [...l.filter((x) => x.file !== f.name), { file: f.name, read: 0, used: 0, months: [], areas: 0, error: msg === 'wrong-en' ? T('ده ملف إنجليزي، ارفعه في خانة الملف الإنجليزي.') : msg === 'wrong-ar' ? T('ده ملف عربي، ارفعه في خانة الملف العربي.') : msg === 'missing-columns' ? T('مش لاقي الأعمدة المطلوبة في الملف ده. ابعته لي وأنا أظبطه.') : msg }])
      }
    }
    setBusy(false)
    loadHave(); loadLists()
  }

  return (
    <div className="mk-up">
      <h1>{T('أرقام السوق')}</h1>
      <div className="mk-drops">
        {(['ar', 'en'] as const).map((lg) => (
          <label key={lg} className={`mk-drop${busy ? ' busy' : ''}`}>
            <input type="file" accept=".csv,text/csv" multiple disabled={busy} onChange={(e) => { onFiles(e.target.files, lg); e.target.value = '' }} />
            <b>{busy ? T('جاري القراءة والحفظ…') : lg === 'ar' ? T('الملف العربي') : T('الملف الإنجليزي')}</b>
          </label>
        ))}
      </div>
      {log.map((s) => (
        <div key={s.file} className={`mk-res${s.error ? ' err' : ''}`}>
          <b>{s.file}</b>
          {s.error ? <span>{s.error}</span> : (
            <span>
              {T(KIND_LABEL[s.kind || 'sale'] || 'مبيعات')} · {T('صفوف')} {s.read.toLocaleString('en-US')} · {T('مستخدمة')} {s.used.toLocaleString('en-US')}
              {s.months.length ? ` · ${s.months[0]} → ${s.months[s.months.length - 1]} · ${s.areas} ${T('منطقة')}` : ''}
              {s.saved != null ? ` · ${T('اتحفظ')} ${s.saved}` : ` · ${T('جاري…')}`}
            </span>
          )}
        </div>
      ))}
      <h2>{T('الشهور الموجودة')}</h2>
      {have.length ? (
        <table className="mk-have"><tbody>
          {have.map((h) => <tr key={`${h.month}${h.kind}`}><td>{h.month}</td><td>{T(KIND_LABEL[h.kind] || 'مبيعات')}</td><td>{h.n.toLocaleString('en-US')} {T('صفقة')}</td></tr>)}
        </tbody></table>
      ) : <p className="mk-sub">{T('لسه مفيش أرقام.')}</p>}
      {lists.length > 0 && (
        <table className="mk-have"><tbody>
          {lists.map((x) => <tr key={x.kind}><td>{T(KIND_LABEL[x.kind])}</td><td>{x.n.toLocaleString('en-US')}</td></tr>)}
        </tbody></table>
      )}
    </div>
  )
}
