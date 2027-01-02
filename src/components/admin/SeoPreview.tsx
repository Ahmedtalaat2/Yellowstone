'use client'
import React from 'react'
import { useDocumentInfo, useFormFields } from '@payloadcms/ui'
import { useT } from './useT'

const sectionFor: Record<string, string> = { projects: 'projects', properties: 'properties', posts: 'blog', areas: 'areas', developers: 'developers' }

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s)

/** Live "how it looks on Google" box for the SEO tab. */
export function SeoPreview() {
  const { collectionSlug } = useDocumentInfo()
  const { T } = useT()
  const path = collectionSlug ? sectionFor[collectionSlug] : ''
  const { title, metaTitle, metaDesc, summary, slug } = useFormFields(([f]) => ({
    title: (f.title?.value as string) || (f.name?.value as string) || '',
    metaTitle: (f['seo.metaTitle']?.value as string) || '',
    metaDesc: (f['seo.metaDescription']?.value as string) || '',
    summary: (f.summary?.value as string) || (f.excerpt?.value as string) || (f.shortDescription?.value as string) || '',
    slug: (f.slug?.value as string) || '',
  }))
  const t = metaTitle || (title ? `${title} | Jisrix Real Estate` : T('عنوان الصفحة'))
  const d = metaDesc || summary || T('الوصف اللي هيظهر تحت العنوان في نتائج جوجل.')
  const base = (process.env.NEXT_PUBLIC_SITE_URL || 'https://jisrix.com').replace(/^https?:\/\//, '').replace(/\/$/, '')
  return (
    <div className="ys-serp">
      <p className="ys-serp-kicker">{T('معاينة جوجل')}</p>
      <div className="ys-serp-box">
        <div className="ys-serp-url" dir="ltr">{base}{path ? ` › ${path}` : ''}{slug ? ` › ${decodeURIComponent(slug)}` : ''}</div>
        <div className="ys-serp-title">{cut(t, 62)}</div>
        <div className="ys-serp-desc">{cut(d, 160)}</div>
      </div>
      <p className="ys-serp-hint">
        {T('العنوان')} {t.length}/60 · {T('الوصف')} {d.length}/155
      </p>
    </div>
  )
}
