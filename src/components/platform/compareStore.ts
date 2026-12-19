'use client'
/** Up to 3 units to compare, kept in the browser. */
const KEY = 'jx-compare'
export const MAX_COMPARE = 3
export const readCompare = (): number[] => { try { return (JSON.parse(localStorage.getItem(KEY) || '[]') as unknown[]).map(Number).filter((n) => n > 0).slice(0, MAX_COMPARE) } catch { return [] } }
export const writeCompare = (ids: number[]) => {
  try { localStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX_COMPARE))) } catch {}
  window.dispatchEvent(new Event('jx-compare'))
}
