import type { Payload } from 'payload'

/**
 * One-way switch from the old brand to Jisrix with demo contact details.
 * Safe to run on every start: it only touches values that still hold the old brand or the old real contact details.
 */
const OLD = {
  phone: '+971 56 120 9110',
  phone2: '+971 55 637 5710',
  whatsapp: '971561209110',
  email: 'info@yellowstonedxb.ae',
  instagram: 'https://www.instagram.com/yellowstone_dubai/',
}
const DEMO = {
  phone: '+971 4 000 0000',
  phone2: '+971 50 000 0000',
  whatsapp: '971500000000',
  email: 'info@jisrix.com',
  address: { ar: 'برج تجريبي، الدور 10، مكتب 1001، الخليج التجاري، دبي', en: 'Demo Tower, Floor 10, Office 1001, Business Bay, Dubai' },
}
const WORDS: [RegExp, string][] = [
  [/Yellowstone Real Estate/g, 'Jisrix Real Estate'],
  [/YELLOWSTONE/g, 'JISRIX'],
  [/Yellowstone/g, 'Jisrix'],
  [/يلو ?ستون/g, 'جسركس'],
]
const swap = (s: string) => WORDS.reduce((a, [r, b]) => a.replace(r, b), s)
const deep = (v: any): any =>
  typeof v === 'string' ? swap(v) : Array.isArray(v) ? v.map(deep) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])) : v

const SKIP = new Set(['id', 'createdAt', 'updatedAt', 'slug', '_status'])

export async function rebrand(payload: Payload) {
  try {
    for (const locale of ['ar', 'en'] as const) {
      const s: any = await payload.findGlobal({ slug: 'site-settings', locale, depth: 0, overrideAccess: true })
      const data: any = {}
      for (const k of ['phone', 'phone2', 'whatsapp', 'email'] as const) if (s[k] === OLD[k]) data[k] = DEMO[k]
      if (s.instagram === OLD.instagram) data.instagram = ''
      if (typeof s.address === 'string' && /citybank/i.test(s.address)) data.address = DEMO.address[locale]
      for (const [k, v] of Object.entries(s)) if (!SKIP.has(k) && !(k in data)) { const n = deep(v); if (JSON.stringify(n) !== JSON.stringify(v)) data[k] = n }
      if (Object.keys(data).length) {
        await payload.updateGlobal({ slug: 'site-settings', locale, data, depth: 0, overrideAccess: true })
        payload.logger.info(`Rebrand: settings (${locale}) ${Object.keys(data).join(', ')}`)
      }
    }
    for (const collection of ['projects', 'posts', 'properties', 'developers', 'areas'] as const) {
      for (const locale of ['ar', 'en'] as const) {
        const r = await payload.find({ collection, locale, depth: 0, limit: 1000, pagination: false, overrideAccess: true, fallbackLocale: false as any })
        for (const doc of r.docs as any[]) {
          const data: any = {}
          for (const [k, v] of Object.entries(doc)) if (!SKIP.has(k)) { const n = deep(v); if (JSON.stringify(n) !== JSON.stringify(v)) data[k] = n }
          if (Object.keys(data).length) {
            try {
              await payload.update({ collection, id: doc.id, locale, data, depth: 0, overrideAccess: true })
              payload.logger.info(`Rebrand: ${collection} ${doc.id} (${locale})`)
            } catch (e) {
              payload.logger.error(`Rebrand: ${collection} ${doc.id} (${locale}) failed: ${(e as Error).message}`)
            }
          }
        }
      }
    }
  } catch (e) {
    payload.logger.error(`Rebrand skipped: ${(e as Error).message}`)
  }
}
