import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { revalidateTag } from 'next/cache'

/**
 * Lists from Dubai Land Department open data: registered projects, brokers and developers.
 * One row per DLD number; the Arabic and English files fill nameAr / nameEn (and text.ar / text.en).
 */
export const DldRecords: CollectionConfig = {
  slug: 'dld-records',
  labels: { singular: { ar: 'سجل الدائرة', en: 'DLD record' }, plural: { ar: 'سجلات الدائرة', en: 'DLD records' } },
  admin: { hidden: true },
  access: { read: () => true, create: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), delete: ({ req }) => isAdmin(req.user as never) },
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
        const b = (await req.json?.().catch(() => ({}))) as { dataset?: string; lang?: string; rows?: { number: string; name: string; text?: Record<string, string>; plain?: Record<string, string> }[] }
        const dataset = ['project', 'broker', 'developer'].includes(String(b?.dataset)) ? String(b.dataset) : null
        const lang = b?.lang === 'en' ? 'en' : 'ar'
        const rows = Array.isArray(b?.rows) ? b.rows.slice(0, 2000) : []
        if (!dataset) return Response.json({ error: 'dataset' }, { status: 400 })
        const nums = rows.map((r) => String(r.number).slice(0, 40)).filter(Boolean)
        const old = await req.payload.find({ collection: 'dld-records' as never, where: { and: [{ dataset: { equals: dataset } }, { number: { in: nums } }] } as never, limit: 0, pagination: false, depth: 0, overrideAccess: true })
        const byNum = new Map((old.docs as unknown as { id: number; number: string; text?: Record<string, unknown>; plain?: Record<string, unknown> }[]).map((d) => [d.number, d]))
        let saved = 0
        for (const r of rows) {
          const number = String(r.number || '').slice(0, 40)
          if (!number || !r.name) continue
          const prev = byNum.get(number)
          const data = {
            dataset, number,
            [lang === 'en' ? 'nameEn' : 'nameAr']: String(r.name).slice(0, 300),
            text: { ...((prev?.text as object) || {}), [lang]: r.text || {} },
            plain: { ...((prev?.plain as object) || {}), ...(r.plain || {}) },
          }
          if (prev) await req.payload.update({ collection: 'dld-records' as never, id: prev.id, data: data as never, overrideAccess: true })
          else await req.payload.create({ collection: 'dld-records' as never, data: data as never, overrideAccess: true })
          saved++
        }
        try { revalidateTag('site', { expire: 0 }) } catch {}
        return Response.json({ ok: true, saved })
      },
    },
  ],
}
