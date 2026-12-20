import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { fromN8n } from '../lib/notify'
import { revalidateTag } from 'next/cache'
import { saveMarketRows, syncFromDubaiPulse } from '../lib/dldSync'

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
    { name: 'nameAr', type: 'text' }, // area name from the Arabic DLD file
    { name: 'nameEn', type: 'text' }, // area name from the English DLD file
    { name: 'area', type: 'relationship', relationTo: 'areas', index: true },
    { name: 'month', type: 'text', required: true, index: true }, // YYYY-MM
    { name: 'kind', type: 'select', required: true, options: [{ label: 'sale', value: 'sale' }, { label: 'rent', value: 'rent' }, { label: 'valuation', value: 'valuation' }] },
    { name: 'count', type: 'number', required: true },
    { name: 'avgPrice', type: 'number' }, // sale: average price, rent: average annual rent
    { name: 'avgSqft', type: 'number' }, // average AED per sq ft
    { name: 'total', type: 'number' },
    { name: 'source', type: 'text', defaultValue: 'DLD' },
  ],
  endpoints: [
    {
      // POST /api/market-stats/sync (manager): pull the last months now from the Dubai Pulse API (keys in site settings)
      path: '/sync',
      method: 'post',
      handler: async (req) => {
        if (!isAdmin(req.user as never)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const r = await syncFromDubaiPulse(req.payload, { force: true })
        return Response.json(r, { status: r.ok ? 200 : 400 })
      },
    },
    {
      // POST /api/market-stats/import  (n8n, header x-webhook-secret)
      // body: { rows: [{ areaKey|areaName, month: 'YYYY-MM', kind: 'sale'|'rent', count, avgPrice, avgSqft, total, emirate?, source? }] }
      path: '/import',
      method: 'post',
      handler: async (req) => {
        if (!fromN8n(req.headers) && !isAdmin(req.user as never)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const b = (await req.json?.().catch(() => ({}))) as { rows?: Record<string, unknown>[] }
        const rows = Array.isArray(b?.rows) ? b.rows.slice(0, 5000) : []
        const { saved, skipped, unmatchedAreas } = await saveMarketRows(req.payload, rows)
        try { revalidateTag('site', { expire: 0 }) } catch {}
        return Response.json({ ok: true, saved, skipped, unmatchedAreas })
      },
    },
  ],
}
