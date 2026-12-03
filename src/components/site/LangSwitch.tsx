'use client'
import { usePublicPath } from './usePublicPath'

/** Shows the English or Arabic version by the URL, so a page (like the 404) can stay static. */
export function LangSwitch({ ar, en }: { ar: React.ReactNode; en: React.ReactNode }) {
  const p = usePublicPath()
  return <>{p === '/en' || p.startsWith('/en/') ? en : ar}</>
}
