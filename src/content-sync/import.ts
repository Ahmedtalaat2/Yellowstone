/**
 * Loads content/ into an EMPTY database (used by the GitHub build).
 * Run: DATABASE_URL=file:./build.db npx payload run src/content-sync/import.ts
 */
import path from 'node:path'
import { getPayload } from 'payload'
import config from '@payload-config'
import { importContent } from './load'

const payload = await getPayload({ config })
const r = await importContent(payload, path.resolve(process.cwd(), process.env.CONTENT_DIR || 'content'))
console.log(`imported ${r.docs} docs, ${r.images} images`)
process.exit(0)
