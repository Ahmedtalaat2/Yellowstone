/**
 * Writes the site content (projects, units, posts, areas, developers, settings, images) to content/.
 * Run: npx payload run src/content-sync/export.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { getPayload } from 'payload'
import config from '@payload-config'
import { CONTENT_COLLECTIONS, fieldsOf, globalFields, toPortable } from './walk'

const payload = await getPayload({ config })
const root = path.resolve(process.cwd(), 'content')
const mediaDir = path.resolve(process.cwd(), process.env.MEDIA_DIR || 'media')
fs.rmSync(root, { recursive: true, force: true })
fs.mkdirSync(path.join(root, 'media'), { recursive: true })

const media = await payload.find({ collection: 'media', limit: 10000, depth: 0, pagination: false, overrideAccess: true, sort: 'createdAt' })
const refs = { media: new Map<number | string, string>(), slugs: new Map<string, Map<number | string, string>>() }
const mediaIndex: Record<string, unknown>[] = []
for (const m of media.docs as any[]) {
  if (!m.filename) continue
  refs.media.set(m.id, m.filename)
  fs.copyFileSync(path.join(mediaDir, m.filename), path.join(root, 'media', m.filename))
  mediaIndex.push({ file: m.filename, alt: m.alt || '', ...(m.focalX != null ? { focalX: m.focalX, focalY: m.focalY } : {}) })
}
fs.writeFileSync(path.join(root, 'media.json'), JSON.stringify(mediaIndex, null, 2) + '\n')

for (const c of CONTENT_COLLECTIONS) {
  const r = await payload.find({ collection: c, limit: 10000, depth: 0, pagination: false, draft: true, locale: 'all' as any, overrideAccess: true })
  refs.slugs.set(c, new Map((r.docs as any[]).map((d) => [d.id, d.slug])))
}
let n = 0
for (const c of CONTENT_COLLECTIONS) {
  fs.mkdirSync(path.join(root, c), { recursive: true })
  const r = await payload.find({ collection: c, limit: 10000, depth: 0, pagination: false, draft: true, locale: 'all' as any, overrideAccess: true, sort: 'createdAt' })
  for (const [i, d] of (r.docs as any[]).entries()) {
    const out = { ...toPortable(fieldsOf(payload, c), d, refs), _order: i, ...(d._status ? { _status: d._status } : {}), createdAt: d.createdAt }
    fs.writeFileSync(path.join(root, c, `${d.slug}.json`), JSON.stringify(out, null, 2) + '\n')
    n++
  }
}
const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0, locale: 'all' as any, overrideAccess: true })
fs.writeFileSync(path.join(root, 'settings.json'), JSON.stringify(toPortable(globalFields(payload, 'site-settings'), settings, refs), null, 2) + '\n')
console.log(`exported ${n} docs, ${mediaIndex.length} images`)
process.exit(0)
