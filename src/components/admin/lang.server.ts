import { cache } from 'react'
import { dateLocale, tr, type Lang } from './dict'

/** The admin language for this request (server components). Set once at the top of a view. */
const box = cache(() => ({ lang: 'ar' as Lang }))
export const setLang = (l?: string) => {
  box().lang = l === 'en' ? 'en' : 'ar'
}
export const getLang = () => box().lang
export const T = (ar: string) => tr(box().lang, ar)
export const dateLoc = () => dateLocale(box().lang)
