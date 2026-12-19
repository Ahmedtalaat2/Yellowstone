import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { fromN8n } from '../lib/notify'
import { revalidateTag } from 'next/cache'

/**
 * Monthly market figures per area (one row = area × month × sale/rent).
 * Filled by n8n from official open data (Dubai Land Department transactions / Ejari rents),
 * already summed up: we never store each transaction (keeps the database small on the VPS).
 */
export const MarketStats: CollectionConfig = {
  slug: 'market-stats',
  labels: { singular: { ar: 'رقم سوق', en: 'Market figure' }, plural: { ar: 'أرقام السوق', en: 'Market figures' } },
  admin: { hidden: true },
  access: { read: () => true, create: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), delete: ({ req }) => isAdmin(req.user as never) },
  timestamps: true,
  indexes: [{ fields: ['areaKey', 'month', 'kind'], unique: true }],
  fields: [
    { name: 'emirate', type: 'text', defaultValue: 'dubai', index: true },
    { name: 'areaKey', type: 'text', required: true, index: true }, // official area name, lower-case
    { name: 'area', type: 'relationship', relationTo: 'areas', index: true },
    { name: 'month', type: 'text', required: true, index: true }, // YYYY-MM
    { name: 'kind', type: 'select', required: true, options: [{ label: 'sale', value: 'sale' }, { label: 'rent', value: 'rent' }] },
    { name: 'count', type: 'number', required: true },
    { name: 'avgPrice', type: 'number' }, // sale: average price, rent: average annual rent
    { name: 'avgSqft', type: 'number' }, // average AED per sq ft
    { name: 'total', type: 'number' },
    { name: 'source', type: 'text', defaultValue: 'DLD' },
  ],
  endpoints: [
    {
      // POST /api/market-stats/import  (n8n, header x-webhook-secret)
      // body: { rows: [{ areaKey|areaName, month: 'YYYY-MM', kind: 'sale'|'rent', count, avgPrice, avgSqft, total, emirate?, source? }] }
      path: '/import',
      method: 'post',
      handler: async (req) => {
        if (!fromN8n(req.headers) && !isAdmin(req.user as never)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const b = (await req.json?.().catch(() => ({}))) as { rows?: Record<string, unknown>[] }
        const rows = Array.isArray(b?.rows) ? b.rows.slice(0, 5000) : []
        const areas = await req.payload.find({ collection: 'areas', limit: 500, depth: 0, overrideAccess: true, locale: 'all' as never })
        const norm = (s: unknown) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()
        const byKey = new Map<string, number>()
        for (const a of areas.docs as unknown as Record<string, unknown>[]) {
          const names = [a.dldName, ...(typeof a.name === 'object' && a.name ? Object.values(a.name as object) : [a.name])]
          for (const n of names) if (n) byKey.set(norm(n), a.id as number)
        }
        let saved = 0, skipped = 0
        for (const r of rows) {
          const areaKey = norm(r.areaKey || r.areaName)
          const month = String(r.month || '')
          const kind = r.kind === 'rent' ? 'rent' : r.kind === 'sale' ? 'sale' : null
          const count = Number(r.count)
          if (!areaKey || !/^\d{4}-\d{2}$/.test(month) || !kind || !(count >= 0)) { skipped++; continue }
          const num = (v: unknown) => (v == null || v === '' || !isFinite(Number(v)) ? null : Math.round(Number(v)))
          const data = { emirate: String(r.emirate || 'dubai'), areaKey, area: byKey.get(areaKey) ?? null, month, kind, count, avgPrice: num(r.avgPrice), avgSqft: num(r.avgSqft), total: num(r.total), source: String(r.source || 'DLD').slice(0, 40) }
          const old = await req.payload.find({ collection: 'market-stats', where: { and: [{ areaKey: { equals: areaKey } }, { month: { equals: month } }, { kind: { equals: kind } }] }, limit: 1, depth: 0, overrideAccess: true })
          if (old.docs[0]) await req.payload.update({ collection: 'market-stats', id: old.docs[0].id, data: data as never, overrideAccess: true })
          else await req.payload.create({ collection: 'market-stats', data: data as never, overrideAccess: true })
          saved++
        }
        try { revalidateTag('site', { expire: 0 }) } catch {}
        return Response.json({ ok: true, saved, skipped, unmatchedAreas: [...new Set(rows.map((r) => norm(r.areaKey || r.areaName)).filter((k) => k && !byKey.has(k)))].slice(0, 50) })
      },
    },
  ],
}
