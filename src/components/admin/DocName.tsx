'use client'
import { useEffect } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useDocumentInfo, useDocumentTitle, useLocale } from '@payloadcms/ui'
import { useT } from './useT'
import { FormBar } from './FormBar'

const NEW: Record<string, string> = {
  projects: 'مشروع جديد', properties: 'وحدة جديدة', areas: 'منطقة جديدة', developers: 'مطوّر جديد', posts: 'مقال جديد', brokers: 'عضو فريق جديد',
  leads: 'عميل جديد', members: 'عميل جديد', consultations: 'استشارة جديدة', users: 'مستخدم جديد', media: 'صورة جديدة',
}

/** Forms with an Arabic and an English part side by side (lib/enSync.ts): their content is always opened in Arabic. */
const BILINGUAL = ['projects', 'properties', 'areas', 'developers']

/** Keep the content language right: Arabic on two-part forms, the admin's own language on the others. */
function useContentLocale(slug?: string) {
  const locale = useLocale()
  const { lang } = useT()
  const path = usePathname()
  const params = useSearchParams()
  const router = useRouter()
  const want = BILINGUAL.includes(slug || '') ? 'ar' : lang
  const code = locale?.code
  useEffect(() => {
    // the page's own document only, not one opened in a side panel
    if (!slug || !code || code === want || !path?.includes(`/collections/${slug}/`)) return
    const q = new URLSearchParams(params?.toString())
    q.set('locale', want)
    router.replace(`${path}?${q}`)
  }, [slug, code, want, path]) // eslint-disable-line react-hooks/exhaustive-deps
}

/** Page title before a name is typed: «مشروع جديد» instead of Payload's "[Untitled]" (browser tab and lists), and the completeness bar. */
export function DocName() {
  const { id, collectionSlug, globalSlug } = useDocumentInfo()
  useContentLocale(collectionSlug)
  const { title, setDocumentTitle } = useDocumentTitle()
  const { T } = useT()
  const label = T(NEW[collectionSlug || ''] || 'بدون اسم')
  useEffect(() => {
    if (globalSlug || (title && !/^\[.*\]$/.test(title))) return
    // after Payload's own effect, which writes the "[...]" name in the same pass
    const t = setTimeout(() => setDocumentTitle(id ? T('بدون اسم') : label))
    return () => clearTimeout(t)
  }, [title, id, label]) // eslint-disable-line react-hooks/exhaustive-deps
  return <FormBar />
}
