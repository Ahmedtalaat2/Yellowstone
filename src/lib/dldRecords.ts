import { sql } from '@payloadcms/db-postgres'
import type { Payload } from 'payload'
import type { ListRow, ListSet } from './dldDatasets'

/**
 * Reads and writes the DLD lists (projects, brokers, developers) straight in Postgres: the brokers file
 * alone has 45,000 rows, too many to save one by one or to load into a page.
 */
type Db = { execute: (q: ReturnType<typeof sql>) => Promise<{ rows: Record<string, unknown>[] }> }
const pg = (payload: Payload): Db | null => (payload.db.name === 'postgres' ? (payload.db as unknown as { drizzle: Db }).drizzle : null)

export type DldDoc = { number: string; nameAr?: string | null; nameEn?: string | null; text?: { ar?: Record<string, string>; en?: Record<string, string> } | null; plain?: Record<string, string> | null }

const clean = (v: unknown, max = 500) => String(v ?? '').replaceAll('\u0000', '').trim().slice(0, max)
const cleanAll = (o?: Record<string, unknown>) => Object.fromEntries(Object.entries(o || {}).map(([k, v]) => [k, clean(v)]))

/** Adds or updates rows by DLD number. A number already saved, or twice in the file, is updated; the other language is kept. */
export async function saveDldRows(payload: Payload, dataset: ListSet, lang: 'ar' | 'en', rows: ListRow[]): Promise<number> {
  const db = pg(payload)
  if (!db) throw new Error('postgres only')
  const byNumber = new Map<string, unknown>()
  for (const r of rows) {
    const number = clean(r.number, 40), name = clean(r.name, 300)
    if (number && name) byNumber.set(number, { number, name, text: { [lang]: cleanAll(r.text) }, plain: cleanAll(r.plain) })
  }
  if (!byNumber.size) return 0
  const name = lang === 'en' ? sql`name_en` : sql`name_ar`
  await db.execute(sql`
    INSERT INTO dld_records (dataset, number, ${name}, text, plain)
    SELECT ${dataset}::enum_dld_records_dataset, r->>'number', r->>'name', r->'text', r->'plain'
    FROM jsonb_array_elements(${JSON.stringify([...byNumber.values()])}::jsonb) r
    ON CONFLICT (dataset, number) DO UPDATE SET
      ${name} = excluded.${name},
      text = coalesce(dld_records.text, '{}'::jsonb) || excluded.text,
      plain = coalesce(dld_records.plain, '{}'::jsonb) || excluded.plain,
      updated_at = now()`)
  return byNumber.size
}

/** Same letters whatever the spelling (أ / ا, ة / ه, ى / ي): applied to the search words and to the stored text. */
export const foldSearch = (t: string) => t.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim()

/** One page of a list, with the number of matches and whether the list holds anything at all. */
export async function findDldRows(payload: Payload, o: { dataset: ListSet; lang: 'ar' | 'en'; q: string; page: number; per: number }): Promise<{ docs: DldDoc[]; total: number; page: number; any: boolean }> {
  const db = pg(payload)
  if (!db) return { docs: [], total: 0, page: 1, any: false }
  const words = foldSearch(o.q)
  const values = (lang: string) => sql`(SELECT string_agg(value, ' ') FROM jsonb_each_text(coalesce(text->${lang}::text, '{}'::jsonb)))`
  const match = words
    ? sql`AND strpos(regexp_replace(translate(lower(concat_ws(' ', name_ar, name_en, number, ${values('ar')}, ${values('en')})), 'أإآةى', 'اااهي'), '[^a-z0-9\u0600-\u06ff]+', ' ', 'g'), ${words}) > 0`
    : sql``
  const where = sql`dataset = ${o.dataset}::enum_dld_records_dataset ${match}`
  const total = Number((await db.execute(sql`SELECT count(*) AS n FROM dld_records WHERE ${where}`)).rows[0]?.n || 0)
  const any = total > 0 || (await db.execute(sql`SELECT 1 FROM dld_records WHERE dataset = ${o.dataset}::enum_dld_records_dataset LIMIT 1`)).rows.length > 0
  const page = Math.min(Math.max(1, Math.ceil(total / o.per)), Math.max(1, Math.floor(o.page) || 1))
  const count = (k: string) => sql`coalesce(substring(plain->>${k}::text from '^[0-9]{1,9}')::int, 0)`
  const name = o.lang === 'en' ? sql`coalesce(name_en, name_ar)` : sql`coalesce(name_ar, name_en)`
  // projects: most homes first (flats + villas); the others by name
  const order = o.dataset === 'project' ? sql`${count('units')} + ${count('villas')} DESC, number` : sql`${name}, number`
  const { rows } = await db.execute(sql`SELECT number, name_ar AS "nameAr", name_en AS "nameEn", text, plain FROM dld_records WHERE ${where} ORDER BY ${order} LIMIT ${o.per} OFFSET ${(page - 1) * o.per}`)
  return { docs: rows as unknown as DldDoc[], total, page, any }
}
