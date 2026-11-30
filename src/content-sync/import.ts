/**
 * Loads content/ into an EMPTY database (used by the GitHub build).
 * Run: DATABASE_URL=file:./build.db npx payload run src/content-sync/import.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import config from '@payload-config'
import { CONTENT_COLLECTIONS, fieldsOf, fromPortable, globalFields } from './walk'

const payload = await getPayload({ config })
const root = path.resolve(process.cwd(), process.env.CONTENT_DIR || 'content')
// a fresh context per call (a shared one makes storage plugins re-use the first upload)
const opt = () => ({ overrideAccess: true as const, context: { importing: true } })
// Drop list rows that are completely empty (e.g. an "add" click with nothing typed), so one blank row can't block a page.
const isBlank = (v: unknown): boolean =>
  v == null || v === '' || (Array.isArray(v) ? v.every(isBlank) : typeof v === 'object' ? Object.values(v as object).every(isBlank) : false)
const prune = (v: any): any =>
  Array.isArray(v)
    ? v.filter((x) => !(x && typeof x === 'object' && !Array.isArray(x) && isBlank(x))).map(prune)
    : v && typeof v === 'object'
      ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, prune(x)]))
      : v
const read = (p: string) => prune(JSON.parse(fs.readFileSync(p, 'utf8')))
const ids = { media: new Map<string, number | string>(), ids: new Map<string, Map<string, number | string>>() }

const mediaIndex: { file: string; alt?: string; focalX?: number; focalY?: number }[] = fs.existsSync(path.join(root, 'media.json')) ? read(path.join(root, 'media.json')) : []
const listed = new Set(mediaIndex.map((m) => m.file))
for (const f of fs.existsSync(path.join(root, 'media')) ? fs.readdirSync(path.join(root, 'media')) : []) if (!listed.has(f)) mediaIndex.push({ file: f })
for (const m of mediaIndex) {
  const fp = path.join(root, 'media', m.file)
  if (!fs.existsSync(fp)) { console.warn('missing image', m.file); continue }
  const d = await payload.create({ collection: 'media', data: { alt: m.alt || '', ...(m.focalX != null ? { focalX: m.focalX, focalY: m.focalY } : {}) }, filePath: fp, ...opt() })
  ids.media.set(m.file, d.id)
}

let n = 0
for (const c of CONTENT_COLLECTIONS) {
  const dir = path.join(root, c)
  const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.json')) : []
  const docs = files.map((f) => ({ slug: f.replace(/\.json$/, ''), ...read(path.join(dir, f)) })).sort((a, b) => (a._order ?? 1e9) - (b._order ?? 1e9) || String(a.createdAt || '').localeCompare(String(b.createdAt || '')))
  const map = new Map<string, number | string>()
  ids.ids.set(c, map)
  const fields = fieldsOf(payload, c)
  for (const raw of docs) {
    const status = raw._status === 'draft' ? 'draft' : 'published'
    const data = { ...fromPortable(fields, raw, 'ar', ids), slug: raw.slug, _status: status }
    if (raw.createdAt) (data as any).createdAt = raw.createdAt
    try {
      const d = await payload.create({ collection: c, data: data as any, locale: 'ar', draft: status === 'draft', ...opt() })
      map.set(raw.slug, d.id)
      const en = fromPortable(fields, raw, 'en', ids, d)
      const hasEn = JSON.stringify(en) !== '{}'
      if (hasEn) await payload.update({ collection: c, id: d.id, data: { ...en, _status: status } as any, locale: 'en', draft: status === 'draft', ...opt() })
      n++
    } catch (e) {
      console.error(`could not import ${c}/${raw.slug}:`, (e as Error).message)
    }
  }
}
const sp = path.join(root, 'settings.json')
if (fs.existsSync(sp)) {
  const s = read(sp)
  const f = globalFields(payload, 'site-settings')
  const saved = await payload.updateGlobal({ slug: 'site-settings', data: fromPortable(f, s, 'ar', ids) as any, locale: 'ar', ...opt() })
  // keep the same list rows (team, …) so the English update adds to them instead of replacing them
  await payload.updateGlobal({ slug: 'site-settings', data: fromPortable(f, s, 'en', ids, saved as any) as any, locale: 'en', ...opt() })
}
console.log(`imported ${n} docs, ${ids.media.size} images`)
process.exit(0)
