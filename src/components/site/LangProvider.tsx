'use client'
import { createContext, useContext } from 'react'
import { t, type Lang } from '@/lib/i18n'

const Ctx = createContext<Lang>('ar')

export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>
}

export const useLang = () => useContext(Ctx)
export const useT = () => t(useContext(Ctx))
