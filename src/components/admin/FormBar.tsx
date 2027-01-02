'use client'
import React, { useEffect, useRef } from 'react'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCheck, faClockRotateLeft } from '@fortawesome/free-solid-svg-icons'
import { useT } from './useT'

/** what each form can't do without: field, its short name, the tab it is on */
type Need = [key: string, label: string, tab?: number]
const listing = (price: string): Need[] => [['title', 'الاسم', 0], [price, 'السعر', 0], ['permitNumber', 'رقم التصريح', 0], ['mapsLink', 'لينك الخريطة', 0], ['heroImage', 'الصور', 1]]
const NEEDS: Record<string, Need[]> = {
  projects: listing('startingPrice'),
  properties: listing('price'),
  areas: [['name', 'الاسم', 0], ['mapsLink', 'لينك الخريطة', 0], ['image', 'الصورة', 0], ['shortDescription', 'وصف مختصر', 0]],
  developers: [['name', 'الاسم', 0], ['logo', 'اللوجو', 0], ['shortDescription', 'وصف مختصر', 0]],
  posts: [['title', 'العنوان'], ['cover', 'صورة الغلاف'], ['excerpt', 'المقدمة'], ['content', 'المحتوى']],
  brokers: [['name', 'الاسم'], ['role', 'المنصب'], ['photo', 'الصورة'], ['bio', 'نبذة']],
  leads: [['name', 'الاسم'], ['phone', 'الموبايل']],
  consultations: [['name', 'الاسم'], ['phone', 'الموبايل'], ['startsAt', 'الميعاد']],
  members: [['email', 'الإيميل'], ['name', 'الاسم']],
  users: [['name', 'الاسم'], ['username', 'اسم المستخدم']],
  media: [['alt', 'وصف الصورة']],
  'site-settings': [['phone', 'التليفون', 0], ['whatsapp', 'الواتساب', 0], ['email', 'الإيميل', 0], ['address', 'العنوان', 0], ['hours', 'مواعيد العمل', 0]],
}
const PUBLISHED = ['projects', 'properties', 'posts']
const empty = (v: unknown) => v == null || (typeof v === 'string' && !v.trim()) || (typeof v === 'object' && 'root' in (v as object) && !/"text":"[^"]|"type":"(upload|block)"/.test(JSON.stringify(v)))

/** Takes the place of the page title on every edit page (Ahmed, 2027-01-02): how complete the form is, what is missing, beside the save buttons. */
export function FormBar() {
  const { T } = useT()
  const { collectionSlug, globalSlug, id, hasPublishedDoc, unpublishedVersionCount, versionCount } = useDocumentInfo()
  const slug = collectionSlug || globalSlug || ''
  const need = NEEDS[slug] || []
  const box = useRef<HTMLDivElement>(null)
  const missing = useFormFields(([f]) => need.filter(([k]) => empty(f[k]?.value)).map(([k]) => k).join(','))
  useEffect(() => {
    const root = box.current?.closest<HTMLElement>('.collection-edit, .global-edit')
    const bar = box.current?.closest<HTMLElement>('.doc-controls')
    if (!root || !bar) return
    // the tabs stay in view right under this bar, however tall it is
    const size = new ResizeObserver(() => root.style.setProperty('--ys-bar-h', `${bar.offsetHeight}px`))
    size.observe(bar)
    // another tab opens from its start, not from the middle of the page
    const onTab = (e: MouseEvent) => {
      const tabs = (e.target as Element).closest?.('.tabs-field__tab-button')?.closest<HTMLElement>('.tabs-field')
      if (!tabs || tabs.parentElement?.closest('.tabs-field')) return
      const up = tabs.getBoundingClientRect().top - bar.getBoundingClientRect().bottom
      if (up < 0) requestAnimationFrame(() => tabs.scrollIntoView({ block: 'start' }))
    }
    root.addEventListener('click', onTab)
    return () => { size.disconnect(); root.removeEventListener('click', onTab) }
  }, [slug, id])
  if (!need.length) return null
  const left = need.filter(([k]) => missing.split(',').includes(k))
  const pct = Math.round(((need.length - left.length) / need.length) * 100)
  const publishes = PUBLISHED.includes(slug)
  const state = !publishes ? '' : !id ? 'جديد' : !hasPublishedDoc ? 'مسودة' : unpublishedVersionCount ? 'تعديلات لسه مانشرتهاش' : 'منشور'

  const go = ([k, , tab]: Need) => {
    // a form opened in a side panel has its own bar: stay inside it
    const root: ParentNode = box.current?.closest('.collection-edit, .global-edit, form') || document
    if (tab != null) root.querySelectorAll<HTMLButtonElement>('.tabs-field__tab-button')[tab]?.click()
    setTimeout(() => {
      const el = root.querySelector<HTMLElement>(`[id="field-${k}"]`)
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      el?.focus({ preventScroll: true })
    }, 150)
  }
  return (
    <div ref={box} className={`ys-bar ${left.length ? '' : 'ok'}`}>
      <div className="ys-bar-head">
        <span className="ys-ring" role="progressbar" aria-label={T('اكتمال البيانات')} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ '--p': pct } as React.CSSProperties}>
          <b>{left.length ? `${pct}%` : <FontAwesomeIcon icon={faCheck} />}</b>
        </span>
        <span className="ys-bar-text">
          <b>{left.length ? T(publishes ? 'ناقص للنشر' : 'ناقص') : T(publishes && state !== 'منشور' ? 'جاهز للنشر' : 'مكتمل')}</b>
          {state && <small className={state === 'منشور' ? 'live' : ''}>{T(state)}</small>}
        </span>
      </div>
      {left.length > 0 && <div className="ys-bar-need">{left.map((n) => <button key={n[0]} type="button" onClick={() => go(n)}>{T(n[1])}</button>)}</div>}
      {collectionSlug && id && versionCount > 0 && <a className="ys-bar-past" href={`/admin/collections/${collectionSlug}/${id}/versions`} title={T('النسخ السابقة')} aria-label={T('النسخ السابقة')}><FontAwesomeIcon icon={faClockRotateLeft} /></a>}
    </div>
  )
}
