import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'
import { revalidateTag } from 'next/cache'

const norm = (s: unknown) => String(s || '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()
const isArabic = (s: string) => /[\u0600-\u06ff]/.test(s)

/**
 * How many lands / buildings / units each area has (from the DLD Land, Building and Unit files).
 * One row per area × kind; the area takes the same key as its market figures, so Arabic and English
 * files land on the same row (subs.ar / subs.en hold the sub-type counts in each language).
 */
export const MarketStock: CollectionConfig = {
  slug: 'market-stock',
  labels: { singular: { ar: 'مخزون منطقة', en: 'Area stock' }, plural: { ar: 'مخزون المناطق', en: 'Area stock' } },
  admin: { hidden: true },
  access: { read: () => true, create: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), delete: ({ req }) => isAdmin(req.user as never) },
  timestamps: true,
  indexes: [{ fields: ['areaKey', 'kind'], unique: true }],
  fields: [
    { name: 'areaKey', type: 'text', required: true, index: true },
    { name: 'nameAr', type: 'text' },
    { name: 'nameEn', type: 'text' },
    { name: 'area', type: 'relationship', relationTo: 'areas' },
    { name: 'kind', type: 'select', required: true, options: ['land', 'building', 'unit'].map((v) => ({ label: v, value: v })) },
    { name: 'count', type: 'number', required: true },
    { name: 'freehold', type: 'number' },
    { name: 'subs', type: 'json' },
  ],
  endpoints: [
    {
      // POST /api/market-stock/import (manager) body: { kind, lang, rows: [{ areaName, count, freehold, subs }] }
      path: '/import',
      method: 'post',
      handler: async (req) => {
        if (!isAdmin(req.user as never)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const b = (await req.json?.().catch(() => ({}))) as { kind?: string; lang?: string; rows?: { areaName: string; count: number; freehold?: number; subs?: Record<string, number> }[] }
        const kind = ['land', 'building', 'unit'].includes(String(b?.kind)) ? String(b.kind) : null
        if (!kind) return Response.json({ error: 'kind' }, { status: 400 })
        const lang = b?.lang === 'en' ? 'en' : 'ar'
        const rows = Array.isArray(b?.rows) ? b.rows.slice(0, 2000) : []
        // area names → the key their market figures use (sales files already paired Arabic and English names)
        const stats = (await req.payload.find({ collection: 'market-stats', limit: 0, pagination: false, depth: 0, overrideAccess: true, select: { areaKey: true, nameAr: true, nameEn: true, area: true } as never })).docs as unknown as { areaKey: string; nameAr?: string; nameEn?: string; area?: number | null }[]
        const alias = new Map<string, { key: string; area: number | null; nameAr?: string; nameEn?: string }>()
        for (const s of stats) {
          const v = { key: s.areaKey, area: (s.area as number) ?? null, nameAr: s.nameAr || (isArabic(s.areaKey) ? s.areaKey : undefined), nameEn: s.nameEn }
          for (const n of [s.areaKey, s.nameAr, s.nameEn]) if (n && !alias.has(norm(n))) alias.set(norm(n), v)
        }
        const old = (await req.payload.find({ collection: 'market-stock' as never, where: { kind: { equals: kind } } as never, limit: 0, pagination: false, depth: 0, overrideAccess: true })).docs as unknown as { id: number; areaKey: string; subs?: Record<string, unknown> }[]
        const byKey = new Map(old.map((o) => [o.areaKey, o]))
        let saved = 0
        for (const r of rows) {
          const name = String(r.areaName || '').trim()
          if (!name) continue
          const hit = alias.get(norm(name))
          const areaKey = hit?.key || norm(name)
          const prev = byKey.get(areaKey)
          const data = {
            areaKey, kind, count: Math.round(Number(r.count) || 0), freehold: Math.round(Number(r.freehold) || 0), area: hit?.area ?? null,
            nameAr: lang === 'ar' ? name : hit?.nameAr || null, nameEn: lang === 'en' ? name : hit?.nameEn || null,
            subs: { ...((prev?.subs as object) || {}), [lang]: r.subs || {} },
          }
          if (prev) await req.payload.update({ collection: 'market-stock' as never, id: prev.id, data: data as never, overrideAccess: true })
          else { const d = await req.payload.create({ collection: 'market-stock' as never, data: data as never, overrideAccess: true }); byKey.set(areaKey, { id: (d as { id: number }).id, areaKey, subs: data.subs }) }
          saved++
        }
        try { revalidateTag('site', { expire: 0 }) } catch {}
        return Response.json({ ok: true, saved })
      },
    },
  ],
}
