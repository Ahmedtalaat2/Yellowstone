import type { CollectionConfig, PayloadRequest } from 'payload'
import { isAdmin } from '../access'
import { revalidateTag } from 'next/cache'
import { allow, clientIp, tooMany } from '../lib/security'
import { saveHistoryRows } from '../lib/dealHistorySave'
import { sumUp, type HistoryRowIn, type MonthStat } from '../lib/dealHistory'

type Row = { key: string; scope: string; kind: string; nameAr?: string | null; nameEn?: string | null; areaKey?: string | null; areaNameAr?: string | null; areaNameEn?: string | null; months?: Record<string, MonthStat> | null; deals12?: number | null; lastMonth?: string | null }
const q = (req: PayloadRequest, k: string) => { try { return new URL(req.url || '', 'http://x').searchParams.get(k) || '' } catch { return '' } }
const nameOf = (r: Row, lang: string) => (lang === 'en' ? r.nameEn || r.nameAr : r.nameAr || r.nameEn) || r.key
const find = async (req: PayloadRequest, where: Record<string, unknown>, limit = 1) =>
  (await req.payload.find({ collection: 'deal-history' as never, where: where as never, limit, depth: 0, overrideAccess: true })).docs as unknown as Row[]

/**
 * سجل البيع والإيجار: deals per area and per project from the Dubai Land Department files
 * uploaded in «أرقام السوق» (summed up in the browser, see lib/dealHistory.ts). Public data, read by the
 * project and area pages and by «بيتك يسوى كام».
 */
export const DealHistory: CollectionConfig = {
  slug: 'deal-history',
  labels: { singular: { ar: 'سجل صفقات', en: 'Deal history' }, plural: { ar: 'سجل الصفقات', en: 'Deal history' } },
  admin: { hidden: true },
  access: { read: () => true, create: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), delete: ({ req }) => isAdmin(req.user as never) },
  timestamps: true,
  indexes: [{ fields: ['key', 'kind'], unique: true }],
  fields: [
    { name: 'key', type: 'text', required: true, index: true },
    { name: 'scope', type: 'select', required: true, index: true, options: ['area', 'project'].map((v) => ({ label: v, value: v })) },
    { name: 'kind', type: 'select', required: true, index: true, options: ['sale', 'rent'].map((v) => ({ label: v, value: v })) },
    { name: 'nameAr', type: 'text' },
    { name: 'nameEn', type: 'text' },
    { name: 'areaKey', type: 'text', index: true },
    { name: 'areaNameAr', type: 'text' },
    { name: 'areaNameEn', type: 'text' },
    { name: 'area', type: 'relationship', relationTo: 'areas', index: true },
    { name: 'project', type: 'relationship', relationTo: 'projects', index: true },
    { name: 'months', type: 'json' },
    { name: 'deals', type: 'json' },
    { name: 'deals12', type: 'number', index: true },
    { name: 'lastMonth', type: 'text' },
  ],
  endpoints: [
    {
      // POST /api/deal-history/import (manager) body: { rows: HistoryRowIn[] }
      path: '/import',
      method: 'post',
      handler: async (req) => {
        if (!isAdmin(req.user as never)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const b = (await req.json?.().catch(() => ({}))) as { rows?: HistoryRowIn[] }
        const rows = Array.isArray(b?.rows) ? b.rows.slice(0, 600) : []
        const r = await saveHistoryRows(req.payload, rows)
        try { revalidateTag('site', { expire: 0 }) } catch {}
        return Response.json({ ok: true, ...r })
      },
    },
    {
      // GET /api/deal-history/options?lang=ar → areas with deals · &area=<key> → that area's projects
      path: '/options',
      method: 'get',
      handler: async (req) => {
        const lang = q(req, 'lang') === 'en' ? 'en' : 'ar'
        const area = q(req, 'area').slice(0, 200)
        const rows = area
          ? await find(req, { and: [{ scope: { equals: 'project' } }, { kind: { equals: 'sale' } }, { areaKey: { equals: area } }, { deals12: { greater_than: 0 } }] }, 400)
          : await find(req, { and: [{ scope: { equals: 'area' } }, { kind: { equals: 'sale' } }, { deals12: { greater_than: 0 } }] }, 400)
        const list = rows.map((r) => ({ key: r.key, name: nameOf(r, lang), deals: r.deals12 || 0 })).sort((a, b) => a.name.localeCompare(b.name, lang))
        return Response.json({ ok: true, list }, { headers: { 'Cache-Control': 'public, max-age=300' } })
      },
    },
    {
      // GET /api/deal-history/estimate?area=<key>&project=<key>&home=f|v&rooms=0-5&sqft=1200&lang=ar
      path: '/estimate',
      method: 'get',
      handler: async (req) => {
        if (!allow('estimate', clientIp(req), 60, 10 * 60 * 1000)) return tooMany()
        const lang = q(req, 'lang') === 'en' ? 'en' : 'ar'
        const area = q(req, 'area').slice(0, 200)
        const project = q(req, 'project').slice(0, 300)
        const home = q(req, 'home') === 'v' ? 'v' : 'f'
        const roomsN = Number(q(req, 'rooms'))
        const rooms = Number.isInteger(roomsN) && roomsN >= 0 ? Math.min(5, roomsN) : null
        const sqft = Math.round(Number(q(req, 'sqft')) || 0)
        if (!area) return Response.json({ error: 'area' }, { status: 400 })
        if (sqft && (sqft < 150 || sqft > 60000)) return Response.json({ error: 'size' }, { status: 400 })
        const hk = rooms == null ? undefined : `${home}${rooms}`
        const rowsOf = async (kind: string) => {
          const [a] = await find(req, { and: [{ key: { equals: area } }, { kind: { equals: kind } }] })
          const [p] = project ? await find(req, { and: [{ key: { equals: project } }, { kind: { equals: kind } }] }) : []
          return { a, p }
        }
        // the closest figures that have enough deals: project + same home, project, area + same home
        const pickLevel = (r: { a?: Row; p?: Row }) => {
          const tries: [string, Row | undefined, string | undefined, number][] = [
            ['project-home', r.p, hk, 3], ['project', r.p, undefined, 5], ['area-home', r.a, hk, 5], ['area-type', r.a, undefined, 10],
          ]
          for (const [level, row, k, min] of tries) {
            if (!row || (level.endsWith('home') && !k)) continue
            const s = sumUp(row.months, 12, k)
            if (s.deals >= min && (s.sqft || (!sqft && s.price))) return { level, s, row }
          }
          return null
        }
        const sale = await rowsOf('sale')
        const got = pickLevel(sale)
        if (!got) return Response.json({ ok: false, error: 'few' }, { headers: { 'Cache-Control': 'no-store' } })
        const { s, level, row } = got
        const value = sqft && s.sqft ? sqft * s.sqft : s.price
        const low = sqft && s.lo ? sqft * s.lo : value ? Math.round(value * 0.9) : null
        const high = sqft && s.hi ? sqft * s.hi : value ? Math.round(value * 1.1) : null
        const rent = await rowsOf('rent')
        const rg = pickLevel(rent)
        const rentValue = rg ? (sqft && rg.s.sqft ? sqft * rg.s.sqft : rg.s.price) : null
        const round = (n: number | null) => (n == null ? null : n >= 1e6 ? Math.round(n / 1e4) * 1e4 : Math.round(n / 1e3) * 1e3)
        return Response.json({
          ok: true, level, value: round(value), low: round(low), high: round(high), perSqft: s.sqft, deals: s.deals, from: s.from, to: s.to,
          rent: round(rentValue), rentDeals: rg?.s.deals || 0, yield: rentValue && value ? Math.round((rentValue / value) * 1000) / 10 : null,
          areaName: sale.a ? nameOf(sale.a, lang) : '', projectName: sale.p ? nameOf(sale.p, lang) : '', basis: nameOf(row, lang),
        }, { headers: { 'Cache-Control': 'no-store' } })
      },
    },
  ],
}
