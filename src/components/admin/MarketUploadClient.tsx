'use client'
import React, { useEffect, useState } from 'react'
import { useT } from './useT'
import { DldAggregator } from '../../lib/dldAggregate'
import { DealAggregator, type HistoryRowIn } from '../../lib/dealHistory'
import { CsvRecords, splitCsv } from '../../lib/csvRecords'
import { detectDataset, listReader, StockCounter, type Dataset, type ListRow } from '../../lib/dldDatasets'

/**
 * «أرقام السوق»: the manager uploads the official CSV downloaded from Dubai Land Department open data
 * (sales transactions or Ejari rent contracts). The file is read and summed up IN THE BROWSER
 * (one row per area × month × sale/rent: count, median price, median AED/sqft, total), and only
 * those small rows are sent to /api/market-stats/import. The raw file never leaves the computer.
 */

type Status = { lang?: 'ar' | 'en'; file: string; read: number; used: number; kind?: string; months: string[]; areas: number; saved?: number; skipped?: number; error?: string }

type Payload = { endpoint: string; batches: unknown[][]; extra: Record<string, unknown>; names: string[]; history?: HistoryRowIn[] }

const KIND_LABEL: Record<string, string> = { sale: 'مبيعات', rent: 'إيجارات', valuation: 'تقييمات', project: 'مشاريع', developer: 'مطوّرين', land: 'أراضي', building: 'مباني', unit: 'وحدات' }

/** Reads any DLD open-data CSV: works out which file it is from the header, then sums it up or lists it. */
async function readFile(file: File, want: Dataset, onProgress: (s: Status) => void): Promise<{ out: Payload; st: Status }> {
  const st: Status = { file: file.name, read: 0, used: 0, months: [], areas: 0 }
  const reader = file.stream().pipeThrough(new TextDecoderStream()).getReader()
  let buf = ''
  let records = null as CsvRecords | null
  let set = null as Dataset | null
  let agg = null as DldAggregator | null
  let deals = null as DealAggregator | null // sales / rents per project and area (سجل الصفقات)
  let list = null as ReturnType<typeof listReader> | null
  let stock = null as StockCounter | null
  const listed: ListRow[] = []
  let readN = 0
  const sample: string[][] = [] // sales / rents: first rows held back until the date order is known
  let decided = false
  const decide = () => { if (!agg) return; agg.guessDateOrder(sample); decided = true; if (deals) deals.dayFirst = agg.dayFirst; sample.splice(0).forEach((c) => { agg!.add(c); deals?.add(c) }) }
  const line = (l: string) => {
    if (!set) {
      if (!l.trim()) return
      const sep = (l.match(/;/g) || []).length > (l.match(/,/g) || []).length ? ';' : ','
      const heads = splitCsv(l.replace(/^\uFEFF/, ''), sep)
      records = new CsvRecords(sep, heads.length)
      set = detectDataset(heads) || want
      st.kind = set
      if (set === 'sale' || set === 'rent' || set === 'valuation') { agg = new DldAggregator('DLD'); if (!agg.setHeads(heads)) throw new Error('missing-columns'); if (set !== 'valuation') { deals = new DealAggregator(); if (!deals.setHeads(heads)) deals = null } }
      else if (set === 'broker') throw new Error('brokers')
      else if (set === 'project' || set === 'developer') { list = listReader(set, heads); if (!list.ok) throw new Error('missing-columns') }
      else { stock = new StockCounter(set, heads); if (!stock.ok) throw new Error('missing-columns') }
      return
    }
    const c = records!.push(l)
    if (!c) return
    readN++
    if (agg) { if (!decided) { sample.push(c); if (sample.length >= 2000) decide() } else { agg.add(c); deals?.add(c) } }
    else if (list) { const r = list.read(c); if (r) listed.push(r) }
    else if (stock) stock.add(c)
  }
  let last = 0
  for (;;) {
    const { value, done } = await reader.read()
    if (value) buf += value
    let i: number
    while ((i = buf.indexOf('\n')) >= 0) {
      const l = buf.slice(0, i)
      buf = buf.slice(i + 1)
      line(l.replace(/\r$/, ''))
    }
    if (readN - last > 20000) { last = readN; onProgress({ ...st, read: readN }) }
    if (done) { if (buf) line(buf.replace(/\r$/, '')); (records as CsvRecords | null)?.end(); break }
  }
  st.read = readN
  const batch = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))
  if (agg) {
    if (!decided) decide()
    const rows = agg.rows()
    st.used = agg.used
    st.months = [...new Set(rows.map((r) => r.month))].sort()
    st.areas = new Set(rows.map((r) => r.areaName.toLowerCase())).size
    return { out: { endpoint: '/api/market-stats/import', batches: batch(rows, 4000), extra: {}, names: rows.map((r) => r.areaName), history: deals?.rows() }, st }
  }
  if (stock) {
    const rows = stock.rows()
    st.used = stock.used; st.areas = rows.length
    return { out: { endpoint: '/api/market-stock/import', batches: batch(rows, 2000), extra: { kind: set }, names: rows.map((r) => r.areaName) }, st }
  }
  st.used = listed.length
  return { out: { endpoint: '/api/dld-records/import', batches: batch(listed, 500), extra: { dataset: set }, names: listed.map((r) => r.name) }, st }
}

const batchOf = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n))

const TABS = ['sale', 'rent', 'valuation', 'project', 'developer', 'land', 'building', 'unit'] as const
type Tab = (typeof TABS)[number]
const MONTHLY: Tab[] = ['sale', 'rent', 'valuation']

export function MarketUploadClient() {
  const { T } = useT()
  const [tab, setTab] = useState<Tab>('sale')
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState<(Status & { tab: Tab })[]>([])
  const [have, setHave] = useState<{ month: string; kind: string; n: number }[]>([])
  const [lists, setLists] = useState<Record<string, number>>({})
  const loadLists = async () => {
    const one = async (url: string) => (await fetch(url, { credentials: 'include' }).then((r) => r.json()).catch(() => ({}))).totalDocs || 0
    const out: Record<string, number> = {}
    for (const k of ['project', 'developer']) out[k] = await one(`/api/dld-records?limit=1&depth=0&where[dataset][equals]=${k}`)
    for (const k of ['land', 'building', 'unit']) {
      const d = await fetch(`/api/market-stock?limit=0&pagination=false&depth=0&where[kind][equals]=${k}&select[count]=true`, { credentials: 'include' }).then((r) => r.json()).catch(() => ({}))
      out[k] = (d.docs || []).reduce((t: number, x: { count?: number }) => t + (x.count || 0), 0)
    }
    setLists(out)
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

  const onFiles = async (files: FileList | null, lang: 'ar' | 'en', want: Tab) => {
    if (!files?.length) return
    setBusy(true)
    for (const f of Array.from(files)) {
      try {
        const { out, st } = await readFile(f, want, (s) => setLog((l) => [...l.filter((x) => x.file !== f.name), { ...s, tab: want }]))
        // each section takes only its own kind of file, so numbers never get mixed
        if (st.kind && st.kind !== want) throw new Error(`wrong-kind:${st.kind}`)
        // the names tell the file's language: stop if it went in the wrong box
        const ar = out.names.filter((n) => /[\u0600-\u06ff]/.test(n)).length
        if (out.names.length && (lang === 'ar' ? ar < out.names.length / 2 : ar > out.names.length / 2)) throw new Error(lang === 'ar' ? 'wrong-en' : 'wrong-ar')
        let saved = 0, skipped = 0
        for (const rows of out.batches) {
          const body = out.endpoint === '/api/market-stats/import' ? { rows: (rows as Record<string, unknown>[]).map((x) => ({ ...x, nameLang: lang })) } : { ...out.extra, lang, rows }
          const r = await fetch(out.endpoint, { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
          const d = await r.json().catch(() => ({}))
          if (!r.ok) throw new Error(d.error || `${T('الحفظ وقف قبل ما يكمل. ارفع الملف تاني.')} (${r.status})`)
          saved += d.saved || 0; skipped += d.skipped || 0
        }
        // the same file also fills the sales / rent history of each project and area
        for (const rows of batchOf(out.history || [], 300)) {
          const r = await fetch('/api/deal-history/import', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ rows }) })
          if (!r.ok) throw new Error(`${T('الحفظ وقف قبل ما يكمل. ارفع الملف تاني.')} (${r.status})`)
        }
        setLog((l) => [...l.filter((x) => x.file !== f.name), { ...st, saved, skipped, tab: want }])
      } catch (e) {
        const msg = String((e as Error).message || e)
        const other = msg.startsWith('wrong-kind:') ? msg.slice(11) : ''
        const error = other
          ? `${T('ده ملف')} ${T(KIND_LABEL[other] || other)}، ${T('ارفعه في تبويب')} ${T(KIND_LABEL[other] || other)}.`
          : msg === 'brokers' ? T('الوسطاء بيتضافوا يدوي من قسم فريق العمل.') : msg === 'wrong-en' ? T('ده ملف إنجليزي، ارفعه في خانة الملف الإنجليزي.') : msg === 'wrong-ar' ? T('ده ملف عربي، ارفعه في خانة الملف العربي.') : msg === 'missing-columns' ? T('مش لاقي الأعمدة المطلوبة في الملف ده. ابعته لي وأنا أظبطه.') : msg
        setLog((l) => [...l.filter((x) => x.file !== f.name), { file: f.name, read: 0, used: 0, months: [], areas: 0, error, tab: want }])
      }
    }
    setBusy(false)
    loadHave(); loadLists()
  }

  const monthly = MONTHLY.includes(tab)
  const rows = have.filter((h) => h.kind === tab)
  const count = (k: Tab) => (MONTHLY.includes(k) ? have.filter((h) => h.kind === k).length : lists[k] || 0)

  return (
    <div className="mk-up">
      <h1>{T('أرقام السوق')}</h1>
      <div className="mk-tabs" role="tablist">
        {TABS.map((k) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)} disabled={busy && tab !== k}>
            {T(KIND_LABEL[k])}{count(k) > 0 && <i>{MONTHLY.includes(k) ? count(k) : '✓'}</i>}
          </button>
        ))}
      </div>
      <div className="mk-drops">
        {(['ar', 'en'] as const).map((lg) => (
          <label key={lg} className={`mk-drop${busy ? ' busy' : ''}`}>
            <input type="file" accept=".csv,text/csv" multiple disabled={busy} onChange={(e) => { onFiles(e.target.files, lg, tab); e.target.value = '' }} />
            <b>{busy ? T('جاري القراءة والحفظ…') : `${T(KIND_LABEL[tab])} · ${lg === 'ar' ? T('الملف العربي') : T('الملف الإنجليزي')}`}</b>
          </label>
        ))}
      </div>
      {log.filter((s) => s.tab === tab).map((s) => (
        <div key={s.file} className={`mk-res${s.error ? ' err' : ''}`}>
          <b>{s.file}</b>
          {s.error ? <span>{s.error}</span> : (
            <span>
              {T('صفوف')} {s.read.toLocaleString('en-US')} · {T('مستخدمة')} {s.used.toLocaleString('en-US')}
              {s.months.length ? ` · ${s.months[0]} → ${s.months[s.months.length - 1]} · ${s.areas} ${T('منطقة')}` : ''}
              {s.saved != null ? ` · ${T('اتحفظ')} ${s.saved}` : ` · ${T('جاري…')}`}
            </span>
          )}
        </div>
      ))}
      {monthly ? (
        <>
          <h2>{T('الشهور الموجودة')}</h2>
          {rows.length ? (
            <ul className="mk-months">
              {rows.map((h) => <li key={h.month}><b>{h.month}</b><span>{h.n.toLocaleString('en-US')} {T(tab === 'rent' ? 'عقد' : tab === 'valuation' ? 'تقييم' : 'صفقة')}</span></li>)}
            </ul>
          ) : <p className="mk-sub">{T('لسه مفيش أرقام.')}</p>}
        </>
      ) : (
        <>
          <h2>{T('الموجود')}</h2>
          {lists[tab] ? <ul className="mk-months"><li><b>{T(KIND_LABEL[tab])}</b><span>{lists[tab].toLocaleString('en-US')}</span></li></ul> : <p className="mk-sub">{T('لسه مفيش أرقام.')}</p>}
        </>
      )}
    </div>
  )
}
