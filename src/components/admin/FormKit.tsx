'use client'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import { FieldLabel, useField, useForm, useFormFields, useListDrawer, withCondition } from '@payloadcms/ui'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faArrowLeft, faArrowRight, faImages, faPlus, faStar, faXmark } from '@fortawesome/free-solid-svg-icons'
import { AdminSelect } from './AdminSelect'
import { useT } from './useT'
import { commercialTypes, nearbyPlaces, paymentPlans, planSteps, tagPresets, unitTitle, type Pair } from '../../lib/formPresets'

/* Quick inputs for the unit, project, area and developer forms: tap instead of type (Ahmed, 2027-01-02). */

type Any = Record<string, any>
type P = { path: string; field: Any }
const text = (v: unknown, lang: string) => (v && typeof v === 'object' ? (v as Any)[lang] || (v as Any).ar : (v as string)) || ''

/** same shape as Payload's own fields, so AiNotice and the layout rules still find it */
function Box({ path, label, required, wide = true, children }: { path: string; label: unknown; required?: boolean; wide?: boolean; children: React.ReactNode }) {
  const { lang } = useT()
  return (
    <div className={`field-type ys-kit ${wide ? 'ys-wide' : ''}`}>
      <FieldLabel label={text(label, lang)} required={required} path={path} />
      <div className="field-type__wrap"><div><div id={`field-${path}`} tabIndex={-1}>{children}</div></div></div>
    </div>
  )
}
const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button type="button" className="ys-chip" aria-pressed={on} onClick={onClick}>{children}</button>
)

/** a select shown as buttons (one or many) */
export const ChoiceChips = withCondition(function ChoiceChips({ path, field }: P) {
  const { value, setValue } = useField<string | string[] | null>({ path })
  const { lang } = useT()
  const many = Boolean(field.hasMany)
  const on = many ? (Array.isArray(value) ? value : []) : [value as string]
  const pick = (v: string) => {
    if (many) setValue(on.includes(v) ? on.filter((x) => x !== v) : [...on, v])
    else if (v !== value) setValue(v)
  }
  return (
    <Box path={path} label={field.label} required={field.required} wide={many || field.options.length > 4}>
      <div className="ys-chips">{field.options.map((o: Any) => <Chip key={o.value} on={on.includes(o.value)} onClick={() => pick(o.value)}>{text(o.label, lang)}</Chip>)}</div>
    </Box>
  )
})

/** 1 2 3 4 5 6, and a small box for more */
export const CountChips = withCondition(function CountChips({ path, field, from = 1 }: P & { from?: number }) {
  const { value, setValue } = useField<number | null>({ path })
  const { T } = useT()
  const list = Array.from({ length: 7 - from }, (_, i) => i + from)
  const more = value != null && !list.includes(value)
  return (
    <Box path={path} label={field.label} wide={false}>
      <div className="ys-chips">
        {list.map((n) => <Chip key={n} on={value === n} onClick={() => setValue(value === n ? null : n)}>{n === 0 ? T('استوديو') : n}</Chip>)}
        <input className="ys-more" type="number" min={0} inputMode="numeric" aria-label={T('أكتر')} placeholder="7+" value={more ? value : ''} onChange={(e) => setValue(e.target.value === '' ? null : Number(e.target.value))} />
      </div>
    </Box>
  )
})

/** «1.35 مليون درهم» under a price: a missing or extra zero shows at once */
export function PriceHint({ path }: { path: string }) {
  const v = Number(useFormFields(([f]) => f[path]?.value))
  const { T } = useT()
  if (!v) return null
  const n = (x: number) => x.toLocaleString('en-US', { maximumFractionDigits: 3 })
  return <small className="ys-price-hint">{v >= 1e6 ? `${n(v / 1e6)} ${T('مليون درهم')}` : v >= 1000 ? `${n(v / 1000)} ${T('ألف درهم')}` : `${n(v)} ${T('درهم')}`}</small>
}

/** handover: ready, or a quarter; writes Arabic and English together */
export const HandoverField = withCondition(function HandoverField({ path, field }: P) {
  const { value, setValue } = useField<string>({ path })
  const en = useField<string>({ path: 'handoverEn' })
  const { T, lang } = useT()
  const ready = 'جاهز للتسليم الفوري'
  const options = useMemo(() => {
    const now = new Date()
    const q0 = now.getFullYear() * 4 + Math.floor(now.getMonth() / 3)
    const list = [{ v: '', l: '—' }, { v: ready, l: T(ready) }, ...Array.from({ length: 24 }, (_, i) => { const q = q0 + i; const s = `Q${(q % 4) + 1} ${Math.floor(q / 4)}`; return { v: s, l: s } })]
    return value && !list.some((o) => o.v === value) ? [{ v: value, l: value }, ...list] : list
  }, [value, lang]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Box path={path} label={field.label} wide={false}>
      <AdminSelect value={value || ''} options={options} label={text(field.label, lang)} onChange={(v) => { setValue(v); en.setValue(v === ready ? 'Ready now' : v) }} />
    </Box>
  )
})

/** rows of a list as a stable string, so typing elsewhere doesn't redraw it */
function useRows(path: string, keys: string[]): { rows: Any[]; count: number } {
  const s = useFormFields(([f]) => JSON.stringify((f[path]?.rows || []).map((_, i) => Object.fromEntries(keys.map((k) => [k, f[`${path}.${i}.${k}`]?.value ?? null])))))
  return useMemo(() => { const rows = JSON.parse(s || '[]'); return { rows, count: rows.length } }, [s])
}
const cell = (value: unknown) => ({ value, initialValue: value, valid: true, passesCondition: true })
const rowState = (o: Any) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, cell(v)])) as any

/** a list of names (features, amenities): ready-made ones to tap, and a line to add another */
export const TagList = withCondition(function TagList({ path, field, preset }: P & { preset: keyof typeof tagPresets }) {
  const { addFieldRow, removeFieldRow } = useForm()
  const { rows, count } = useRows(path, ['name', 'nameEn'])
  const { T, lang } = useT()
  const [ar, setAr] = useState('')
  const [en, setEn] = useState('')
  const ready = tagPresets[preset]
  const add = (name: string, nameEn: string) => addFieldRow({ path, schemaPath: path, rowIndex: count, subFieldState: rowState({ name, nameEn }) })
  const at = (name: string) => rows.findIndex((r) => String(r.name || '').trim() === name)
  const own = rows.map((r, i) => ({ ...r, i }) as Any).filter((r) => !ready.some((p) => p[0] === String(r.name || '').trim()))
  const addOwn = () => {
    const n = ar.trim()
    if (!n) return
    if (at(n) < 0) add(n, en.trim())
    setAr(''); setEn('')
  }
  const key = (e: React.KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); addOwn() } }
  return (
    <Box path={path} label={field.label}>
      <div className="ys-chips">
        {ready.map((p) => { const i = at(p[0]); return <Chip key={p[0]} on={i >= 0} onClick={() => (i >= 0 ? removeFieldRow({ path, rowIndex: i }) : add(p[0], p[1]))}>{lang === 'en' ? p[1] : p[0]}</Chip> })}
        {own.map((r) => (
          <span key={r.i} className="ys-chip own">{r.name}{r.nameEn ? <bdi> · {r.nameEn}</bdi> : null}
            <button type="button" aria-label={`${T('حذف')} ${r.name}`} onClick={() => removeFieldRow({ path, rowIndex: r.i })}><FontAwesomeIcon icon={faXmark} /></button>
          </span>
        ))}
      </div>
      <div className="ys-add-tag">
        <input value={ar} onChange={(e) => setAr(e.target.value)} onKeyDown={key} placeholder={T('غيرها بالعربي')} aria-label={T('غيرها بالعربي')} />
        <input value={en} onChange={(e) => setEn(e.target.value)} onKeyDown={key} placeholder="English" aria-label="English" dir="ltr" />
        <button type="button" onClick={addOwn} disabled={!ar.trim()} aria-label={T('إضافة')}><FontAwesomeIcon icon={faPlus} /></button>
      </div>
    </Box>
  )
})

/** nearby places: tap to add a row, then only the minutes are left to type */
export function NearbyQuick() {
  const { addFieldRow } = useForm()
  const { rows, count } = useRows('nearby', ['place'])
  const { lang } = useT()
  const left = nearbyPlaces.filter((p) => !rows.some((r) => r.place === p[0]))
  if (!left.length) return null
  return (
    <div className="field-type ys-kit ys-wide"><div className="ys-chips">
      {left.map((p) => <Chip key={p[0]} on={false} onClick={() => addFieldRow({ path: 'nearby', schemaPath: 'nearby', rowIndex: count, subFieldState: rowState({ place: p[0], placeEn: p[1], minutes: null }) })}>+ {lang === 'en' ? p[1] : p[0]}</Chip>)}
    </div></div>
  )
}

/** payment plan: 60/40 and friends in one tap. Hand-written steps are never replaced. */
export function PlanQuick() {
  const { addFieldRow, removeFieldRow } = useForm()
  const { rows, count } = useRows('paymentPlan', ['label', 'percent'])
  const { T, lang } = useT()
  const isPlan = (s: number[]) => count === 3 && rows.every((r, i) => r.label === planSteps[i][0] && Number(r.percent) === s[i])
  const free = count === 0 || paymentPlans.some((p) => isPlan(p.split))
  const [open, setOpen] = useState(false)
  const fold = !open && paymentPlans.some((p) => isPlan(p.split))
  const total = rows.reduce((a, r) => a + (Number(r.percent) || 0), 0)
  const use = (split: number[]) => {
    for (let i = count - 1; i >= 0; i--) removeFieldRow({ path: 'paymentPlan', rowIndex: i })
    planSteps.forEach((s, i) => addFieldRow({ path: 'paymentPlan', schemaPath: 'paymentPlan', rowIndex: i, subFieldState: rowState({ label: s[0], labelEn: s[1], percent: split[i] }) }))
  }
  return (
    <div className={`field-type ys-kit ys-wide ${fold ? 'ys-plan-fold' : ''}`}>
      <span className="field-label">{T('خطة دفع جاهزة')}</span>
      <div className="ys-chips">
        {free && paymentPlans.map((p) => <Chip key={p.name} on={isPlan(p.split)} onClick={() => !isPlan(p.split) && use(p.split)}><bdi dir="ltr">{p.name}</bdi></Chip>)}
        {count > 0 && <b className={`ys-total ${total === 100 ? 'ok' : ''}`}>{T('المجموع')} {total}%</b>}
      </div>
      {fold && <p className="ys-plan-line">{rows.map((r, i) => `${lang === 'en' ? planSteps[i][1] : r.label} ${r.percent}%`).join(' · ')} <button type="button" onClick={() => setOpen(true)}>{T('تعديل')}</button></p>}
    </div>
  )
}

// one object for good: a new one on every draw makes the picker load again and again
const LIBRARY: Parameters<typeof useListDrawer>[0] = { collectionSlugs: ['media'], filterOptions: { media: { mimeType: { contains: 'image' } } } }
type Pic = { id: number; url: string; name: string }
/** every photo in one place: many at once, the first is the main one, tap the star to change it */
export const PhotoBoard = withCondition(function PhotoBoard({ path }: P) {
  const { addFieldRow, removeFieldRow, moveFieldRow, getField, setModified } = useForm()
  const hero = useField<number | Any | null>({ path: 'heroImage' })
  const { rows } = useRows(path, ['image'])
  const { T } = useT()
  const idOf = (v: any): number | null => (v && typeof v === 'object' ? v.id ?? v.value ?? null : v ?? null)
  const heroId = idOf(hero.value)
  const ids = rows.map((r) => idOf(r.image))
  const [pics, setPics] = useState<Record<string, Pic>>({})
  const [busy, setBusy] = useState<{ done: number; all: number } | null>(null)
  const [bad, setBad] = useState<string[]>([])
  const input = useRef<HTMLInputElement>(null)
  const [Library, LibraryOpen, { closeDrawer }] = useListDrawer(LIBRARY)

  const need = [heroId, ...ids].filter((x): x is number => x != null && !pics[x]).join(',')
  useEffect(() => {
    if (!need) return
    let live = true
    fetch(`/api/media?where[id][in]=${need}&limit=200&depth=0`, { credentials: 'include' }).then((r) => r.json()).then((j) => {
      if (live) setPics((p) => ({ ...p, ...Object.fromEntries((j.docs || []).map((d: Any) => [d.id, { id: d.id, url: d.sizes?.thumb?.url || d.thumbnailURL || d.url, name: d.filename }])) }))
    }).catch(() => {})
    return () => { live = false }
  }, [need])

  const append = (list: number[]) => {
    const now = [...list]
    if (!idOf(getField('heroImage')?.value) && now.length) hero.setValue(now.shift()!)
    const start = getField(path)?.rows?.length || 0
    now.forEach((id, i) => addFieldRow({ path, schemaPath: path, rowIndex: start + i, subFieldState: rowState({ image: id }) }))
  }
  async function upload(files: File[]) {
    if (!files.length || busy) return
    setBad([])
    setBusy({ done: 0, all: files.length })
    const out: (number | null)[] = files.map(() => null)
    let next = 0
    const failed: string[] = []
    const worker = async () => {
      while (next < files.length) {
        const i = next++
        try {
          const body = new FormData()
          // phones call every photo "image.jpg", and two files with one name can't go up together
          const dot = files[i].name.lastIndexOf('.')
          const stem = dot > 0 ? files[i].name.slice(0, dot) : files[i].name
          body.append('file', files[i], `${stem}-${Math.random().toString(36).slice(2, 8)}${dot > 0 ? files[i].name.slice(dot) : ''}`)
          body.append('_payload', '{}')
          const r = await fetch('/api/media?depth=0', { method: 'POST', body, credentials: 'include' })
          const d = (await r.json())?.doc
          if (!r.ok || !d?.id) throw new Error()
          out[i] = d.id
        } catch { failed.push(files[i].name) }
        setBusy((b) => b && { ...b, done: b.done + 1 })
      }
    }
    await Promise.all([worker(), worker(), worker()])
    append(out.filter((x): x is number => x != null))
    setBad(failed)
    setBusy(null)
  }
  const makeMain = (i: number) => {
    const id = ids[i]
    if (id == null) return
    const old = heroId
    removeFieldRow({ path, rowIndex: i })
    if (old != null) addFieldRow({ path, schemaPath: path, rowIndex: 0, subFieldState: rowState({ image: old }) })
    hero.setValue(id)
  }
  const dropMain = () => {
    const first = ids.findIndex((x) => x != null)
    if (first < 0) hero.setValue(null)
    else { hero.setValue(ids[first]); removeFieldRow({ path, rowIndex: first }) }
    setModified(true)
  }
  const pic = (id: number | null) => (id != null && pics[id] ? <img src={pics[id].url} alt="" /> : <i className="ys-pic-wait" />)
  return (
    <Box path="heroImage" label={T('الصور')} required>
      <div className="ys-drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); upload([...e.dataTransfer.files].filter((f) => f.type.startsWith('image/'))) }}>
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif" multiple hidden onChange={(e) => { const f = [...(e.target.files || [])]; e.target.value = ''; upload(f) }} />
        <button type="button" className="ys-drop-main" disabled={!!busy} onClick={() => input.current?.click()}><FontAwesomeIcon icon={faImages} /> {busy ? `${T('بيترفع')} ${busy.done}/${busy.all}` : T('ارفع كل الصور مرة واحدة')}</button>
        <LibraryOpen className="ys-drop-lib">{T('من الصور المرفوعة')}</LibraryOpen>
      </div>
      <Library onSelect={({ doc }) => { append([doc.id as number]); closeDrawer() }} allowCreate={false} />
      {bad.length > 0 && <p className="ys-bad" role="alert">{T('ماترفعتش')}: <bdi>{bad.join(', ')}</bdi></p>}
      {(heroId != null || ids.length > 0) && (
        <div className="ys-pics">
          {heroId != null && <figure className="main">{pic(heroId)}<figcaption>{T('الرئيسية')}</figcaption><button type="button" className="x" aria-label={T('حذف الصورة')} onClick={dropMain}><FontAwesomeIcon icon={faXmark} /></button></figure>}
          {ids.map((id, i) => (
            <figure key={`${id}-${i}`}>{pic(id)}
              <button type="button" className="x" aria-label={T('حذف الصورة')} onClick={() => removeFieldRow({ path, rowIndex: i })}><FontAwesomeIcon icon={faXmark} /></button>
              <div className="tools">
                <button type="button" aria-label={T('قدّم الصورة')} disabled={i === 0} onClick={() => moveFieldRow({ path, moveFromIndex: i, moveToIndex: i - 1 })}><FontAwesomeIcon icon={faArrowRight} className="ys-flip" /></button>
                <button type="button" aria-label={T('خليها الرئيسية')} title={T('خليها الرئيسية')} onClick={() => makeMain(i)}><FontAwesomeIcon icon={faStar} /></button>
                <button type="button" aria-label={T('أخّر الصورة')} disabled={i === ids.length - 1} onClick={() => moveFieldRow({ path, moveFromIndex: i, moveToIndex: i + 1 })}><FontAwesomeIcon icon={faArrowLeft} className="ys-flip" /></button>
              </div>
            </figure>
          ))}
        </div>
      )}
    </Box>
  )
})

const api = async (c: string, id: unknown, locale: string) => (await fetch(`/api/${c}/${id}?locale=${locale}&depth=0`, { credentials: 'include' })).json()
const relId = (v: any) => (v && typeof v === 'object' ? v.id ?? v.value : v) || null

/** fills what can be worked out: the unit's name in both languages, area and developer from the project, commercial from the type. Draws nothing. */
export function UnitAuto() {
  const f = useFormFields(([x]) => JSON.stringify([x.type?.value, x.bedrooms?.value, x.purpose?.value, x.size?.value, relId(x.project?.value), relId(x.area?.value)]))
  const [type, beds, purpose, size, project, area] = JSON.parse(f) as [string, number, string, number, number | null, number | null]
  const title = useField<string>({ path: 'title' })
  const titleEn = useField<string>({ path: 'titleEn' })
  const category = useField<string>({ path: 'category' })
  const bedrooms = useField<number>({ path: 'bedrooms' })
  const areaF = useField<number>({ path: 'area' })
  const developer = useField<number>({ path: 'developer' })
  const names = useRef<Record<string, Promise<Pair | null>>>({})
  const last = useRef<Pair | null>(null)
  const firstType = useRef(type)
  const firstProject = useRef(project)
  const live = useRef({ title, titleEn, areaF, developer })
  live.current = { title, titleEn, areaF, developer }

  useEffect(() => {
    if (!type || type === firstType.current) return
    firstType.current = type
    category.setValue(commercialTypes.includes(type) ? 'commercial' : 'residential')
    if (type === 'studio') bedrooms.setValue(0)
  }, [type]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (project === firstProject.current) return
    firstProject.current = project
    if (!project) return
    let on = true
    api('projects', project, 'ar').then((p) => {
      if (!on) return
      if (p.area && !relId(live.current.areaF.value)) live.current.areaF.setValue(relId(p.area))
      if (p.developer && !relId(live.current.developer.value)) live.current.developer.setValue(relId(p.developer))
    }).catch(() => {})
    return () => { on = false }
  }, [project])

  useEffect(() => {
    let on = true
    const name = (c: string, id: number | null, key: string) => {
      if (!id) return Promise.resolve(null)
      return (names.current[`${c}${id}`] ||= Promise.all([api(c, id, 'ar'), api(c, id, 'en')]).then(([a, e]) => (a[key] ? ([a[key], a[`${key}En`] || e[key] || a[key]] as Pair) : null)).catch(() => null))
    }
    const wait = setTimeout(async () => {
      const [p, a] = await Promise.all([name('projects', project, 'title'), name('areas', area, 'name')])
      if (!on) return
      const next = unitTitle({ type, beds, purpose, size, project: p, area: a })
      const before = last.current
      if (!next) return
      last.current = next
      // a name someone typed is never touched
      const put = (fld: { value?: string; setValue: (v: string) => void }, i: 0 | 1) => { const v = (fld.value || '').trim(); if (v !== next[i] && (!v || v === before?.[i])) fld.setValue(next[i]) }
      const own = (live.current.title.value || '').trim()
      const auto = !own || own === before?.[0] || own === next[0]
      put(live.current.title, 0)
      if (auto) put(live.current.titleEn, 1)
    }, 350)
    return () => { on = false; clearTimeout(wait) }
  }, [f]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

const NEED: [string, string, number][] = [['price', 'السعر', 0], ['title', 'الاسم', 0], ['permitNumber', 'رقم التصريح', 0], ['mapsLink', 'لينك الخريطة', 0], ['heroImage', 'الصور', 1]]
/** what is still missing before publishing; a tap goes to it */
export function PublishBar({ priceField = 'price' }: { priceField?: string }) {
  const { T } = useT()
  const need = NEED.map(([k, l, t]) => [k === 'price' ? priceField : k, l, t] as [string, string, number])
  const s = useFormFields(([f]) => need.filter(([k]) => { const v = f[k]?.value; return v == null || (typeof v === 'string' && !v.trim()) }).map(([k]) => k).join(','))
  const left = need.filter(([k]) => s.split(',').includes(k))
  const go = (k: string, tab: number) => {
    document.querySelectorAll<HTMLButtonElement>('.document-fields .tabs-field__tab-button')[tab]?.click()
    setTimeout(() => {
      const el = document.getElementById(`field-${k}`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el?.focus({ preventScroll: true })
    }, 150)
  }
  return (
    <div className={`field-type ys-kit ys-wide ys-need ${left.length ? '' : 'ok'}`}>
      <div className="ys-need-line"><i style={{ width: `${((need.length - left.length) / need.length) * 100}%` }} /></div>
      {left.length ? <><b>{T('ناقص للنشر')}</b>{left.map(([k, l, t]) => <button key={k} type="button" onClick={() => go(k, t)}>{T(l)}</button>)}</> : <b>{T('جاهز للنشر')}</b>}
    </div>
  )
}
