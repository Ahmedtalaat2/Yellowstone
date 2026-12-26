import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { revalidateTag } from 'next/cache'
import { LIST_SETS, type ListRow } from '../lib/dldDatasets'
import { saveDldRows } from '../lib/dldRecords'

/**
 * Lists from Dubai Land Department open data: registered projects and developers.
 * One row per DLD number; the Arabic and English files fill nameAr / nameEn (and text.ar / text.en).
 */
export const DldRecords: CollectionConfig = {
  slug: 'dld-records',
  labels: { singular: { ar: 'سجل الدائرة', en: 'DLD record' }, plural: { ar: 'سجلات الدائرة', en: 'DLD records' } },
  admin: { hidden: true },
  // brokers from the DLD file are not shown: the site lists only our own brokers (collections/Brokers.ts)
  access: { read: ({ req }) => (isAdmin(req.user as never) ? true : { dataset: { not_equals: 'broker' } }), create: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), delete: ({ req }) => isAdmin(req.user as never) },
  timestamps: true,
  indexes: [{ fields: ['dataset', 'number'], unique: true }],
  fields: [
    { name: 'dataset', type: 'select', required: true, index: true, options: ['project', 'broker', 'developer'].map((v) => ({ label: v, value: v })) },
    { name: 'number', type: 'text', required: true, index: true },
    { name: 'nameAr', type: 'text', index: true },
    { name: 'nameEn', type: 'text', index: true },
    { name: 'text', type: 'json' }, // { ar: {...}, en: {...} } e.g. developer, area, status, office
    { name: 'plain', type: 'json' }, // numbers and dates, same in both files
  ],
  endpoints: [
    {
      // POST /api/dld-records/import (manager) body: { dataset, lang: 'ar'|'en', rows: ListRow[] }
      path: '/import',
      method: 'post',
      handler: async (req) => {
        if (!isAdmin(req.user as never)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const b = (await req.json?.().catch(() => ({}))) as { dataset?: string; lang?: string; rows?: ListRow[] }
        const dataset = LIST_SETS.find((d) => d === b?.dataset)
        const lang = b?.lang === 'en' ? 'en' : 'ar'
        const rows = Array.isArray(b?.rows) ? b.rows.slice(0, 2000) : []
        if (!dataset) return Response.json({ error: 'dataset' }, { status: 400 })
        const saved = await saveDldRows(req.payload, dataset, lang, rows)
        try { revalidateTag('site', { expire: 0 }) } catch {}
        return Response.json({ ok: true, saved })
      },
    },
  ],
}
