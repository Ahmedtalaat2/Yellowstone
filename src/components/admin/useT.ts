'use client'
import { useTranslation } from '@payloadcms/ui'
import { tr } from './dict'

/** Admin language on the client: same dictionary as the server screens. */
export function useT() {
  const { i18n } = useTranslation()
  const lang = i18n?.language === 'en' ? 'en' : 'ar'
  return { lang, T: (ar: string) => tr(lang, ar) }
}
