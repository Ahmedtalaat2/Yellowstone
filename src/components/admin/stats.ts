import type { Payload } from 'payload'
import { T } from './lang.server'

/** Data layer for the dashboard and analytics screens (server only). Reads our own page-views table. */

export type Range = { key: string; from: string; to: string; days: string[]; label: string }

const DAY = 86400e3
export const dubaiDay = (d = new Date()) => new Date(d.getTime() + 4 * 3600e3).toISOString().slice(0, 10)
const addDays = (day: string, n: number) => new Date(new Date(day + 'T00:00:00Z').getTime() + n * DAY).toISOString().slice(0, 10)
const validDay = (v?: string) => (v && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : '')

export function getRange(sp: Record<string, string | string[] | undefined> = {}, fallback = '7'): Range {
  const one = (k: string) => (Array.isArray(sp[k]) ? sp[k]?.[0] : sp[k]) as string | undefined
  const key = one('range') || fallback
  const today = dubaiDay()
  let from = today
  let to = today
  if (key === 'custom') {
    from = validDay(one('from')) || addDays(today, -6)
    to = validDay(one('to')) || today
    if (from > to) [from, to] = [to, from]
    if ((new Date(to).getTime() - new Date(from).getTime()) / DAY > 366) from = addDays(to, -366)
  } else if (key !== 'today') {
    const n = key === '30' ? 30 : key === '90' ? 90 : 7
    from = addDays(today, -(n - 1))
  }
  const days: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d)
  const label = key === 'today' ? T('اليوم') : key === '30' ? T('آخر 30 يوم') : key === '90' ? T('آخر 90 يوم') : key === 'custom' ? `${from} ← ${to}` : T('آخر 7 أيام')
  return { key, from, to, days, label }
}

/** The same-length period just before this one, for comparison. */
export const previousRange = (r: Range): Range => {
  const n = r.days.length
  const to = addDays(r.from, -1)
  const from = addDays(to, -(n - 1))
  const days: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) days.push(d)
  return { key: 'prev', from, to, days, label: T('الفترة السابقة') }
}

type View = { day: string; visitor: string; source?: string | null; kind?: string | null; refId?: number | null; path: string; device?: string | null }

export async function loadViews(payload: Payload, r: Range): Promise<View[]> {
  const res = await payload.find({
    collection: 'page-views',
    where: { and: [{ day: { greater_than_equal: r.from } }, { day: { less_than_equal: r.to } }] },
    pagination: false,
    depth: 0,
    select: { day: true, visitor: true, source: true, kind: true, refId: true, path: true, device: true },
    overrideAccess: true,
  })
  return res.docs as unknown as View[]
}

const sourceNamesAr: Record<string, string> = {
  direct: 'دخول مباشر', google: 'جوجل', search: 'محركات بحث أخرى', instagram: 'إنستجرام', facebook: 'فيسبوك',
  whatsapp: 'واتساب', tiktok: 'تيك توك', social: 'سوشيال ميديا أخرى', campaign: 'حملات إعلانية', other: 'مواقع أخرى', internal: 'من داخل الموقع',
}
export const sourceNames: Record<string, string> = new Proxy(sourceNamesAr, { get: (o, k: string) => (o[k] ? T(o[k]) : undefined) })

export function summarize(views: View[], r: Range) {
  const visitors = new Set(views.map((v) => v.visitor))
  const perDay = new Map(r.days.map((d) => [d, { views: 0, visitors: new Set<string>() }]))
  const sources = new Map<string, Set<string>>()
  const pages = new Map<string, number>()
  const projects = new Map<number, number>()
  const devices = { mobile: 0, desktop: 0 }
  // the source of a visit is where its first page view came from
  const firstSeen = new Map<string, string>()
  for (const v of views) {
    const d = perDay.get(v.day)
    if (d) { d.views++; d.visitors.add(v.visitor) }
    if (v.source && v.source !== 'internal' && !firstSeen.has(v.visitor)) firstSeen.set(v.visitor, v.source)
    pages.set(v.path, (pages.get(v.path) || 0) + 1)
    if (v.kind === 'project' && v.refId) projects.set(v.refId, (projects.get(v.refId) || 0) + 1)
    if (v.device === 'mobile') devices.mobile++; else devices.desktop++
  }
  for (const [vis, src] of firstSeen) {
    if (!sources.has(src)) sources.set(src, new Set())
    sources.get(src)!.add(vis)
  }
  const unattributed = visitors.size - firstSeen.size
  if (unattributed > 0) sources.set('direct', new Set([...(sources.get('direct') || []), ...Array.from({ length: unattributed }, (_, i) => `x${i}`)]))
  return {
    views: views.length,
    visitors: visitors.size,
    series: r.days.map((d) => ({ day: d, views: perDay.get(d)!.views, visitors: perDay.get(d)!.visitors.size })),
    sources: [...sources.entries()].map(([k, s]) => ({ key: k, label: sourceNames[k] || k, value: s.size })).sort((a, b) => b.value - a.value),
    pages: [...pages.entries()].map(([path, value]) => ({ path, value })).sort((a, b) => b.value - a.value),
    projects: [...projects.entries()].map(([id, value]) => ({ id, value })).sort((a, b) => b.value - a.value),
    devices,
  }
}

export const isDemo = (views: { visitor: string }[]) => views.some((v) => v.visitor.startsWith('demo'))

export const pct = (now: number, before: number) => (before ? Math.round(((now - before) / before) * 100) : now ? 100 : 0)

export const fmtNum = (n: number) => new Intl.NumberFormat('en-US').format(n)

export const pageName = (path: string) => {
  const map: Record<string, string> = { '/': 'الرئيسية', '/projects': 'كل المشاريع', '/properties': 'كل الوحدات', '/blog': 'المدونة', '/areas': 'المناطق', '/developers': 'المطوّرين', '/contact': 'تواصل معنا', '/about': 'من نحن' }
  if (map[path]) return T(map[path])
  const m = path.match(/^\/(projects|properties|blog|areas|developers)\/(.+)$/)
  if (!m) return path
  const t = { projects: 'مشروع', properties: 'وحدة', blog: 'مقال', areas: 'منطقة', developers: 'مطوّر' }[m[1] as 'projects']
  return `${T(t)}: ${decodeURIComponent(m[2]).replace(/-/g, ' ')}`
}
