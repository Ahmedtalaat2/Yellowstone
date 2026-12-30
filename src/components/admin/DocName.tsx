'use client'
import { useEffect } from 'react'
import { useDocumentInfo, useDocumentTitle } from '@payloadcms/ui'
import { useT } from './useT'

const NEW: Record<string, string> = {
  projects: 'مشروع جديد', properties: 'وحدة جديدة', areas: 'منطقة جديدة', developers: 'مطوّر جديد', posts: 'مقال جديد', brokers: 'عضو فريق جديد',
  leads: 'عميل جديد', members: 'عميل جديد', consultations: 'استشارة جديدة', users: 'مستخدم جديد', media: 'صورة جديدة',
}

/** Page title before a name is typed: «مشروع جديد» instead of Payload's "[Untitled]". Renders nothing itself. */
export function DocName() {
  const { id, collectionSlug } = useDocumentInfo()
  const { title, setDocumentTitle } = useDocumentTitle()
  const { T } = useT()
  const label = T(NEW[collectionSlug || ''] || 'بدون اسم')
  useEffect(() => {
    if (title && !/^\[.*\]$/.test(title)) return
    // after Payload's own effect, which writes the "[...]" name in the same pass
    const t = setTimeout(() => setDocumentTitle(id ? T('بدون اسم') : label))
    return () => clearTimeout(t)
  }, [title, id, label]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}
