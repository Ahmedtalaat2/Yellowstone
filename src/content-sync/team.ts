import fs from 'node:fs'
import path from 'node:path'
import type { Payload } from 'payload'

/**
 * First team members (Ahmed 2027-01-01): Amr Naguib, Ahmed El Gamal and four sample people with made-up photos, marked as samples.
 * Each is added once. The photo in the media library is the mark that it was done, so someone edited or removed in the admin never comes back.
 */
const TEAM = [
  { file: 'team-amr-naguib.jpg', name: { ar: 'عمرو نجيب', en: 'Amr Naguib' }, role: { ar: 'مالك الشركة', en: 'Company owner' } },
  { file: 'team-ahmed-elgamal.jpg', name: { ar: 'أحمد الجمل', en: 'Ahmed El Gamal' }, role: { ar: 'منشئ ومطوّر المنصة', en: 'Platform founder and developer' } },
  { file: 'team-sample-1.jpg', name: { ar: 'سارة (تجريبي)', en: 'Sara (sample)' }, role: { ar: 'مستشارة عقارية', en: 'Property consultant' } },
  { file: 'team-sample-2.jpg', name: { ar: 'نور (تجريبي)', en: 'Nour (sample)' }, role: { ar: 'خدمة العملاء', en: 'Client care' } },
  { file: 'team-sample-3.jpg', name: { ar: 'ليلى (تجريبي)', en: 'Layla (sample)' }, role: { ar: 'تسويق عقاري', en: 'Property marketing' } },
  { file: 'team-sample-4.jpg', name: { ar: 'مريم (تجريبي)', en: 'Mariam (sample)' }, role: { ar: 'تنسيق المعاينات', en: 'Viewings coordinator' } },
]

export async function addTeam(payload: Payload, root: string) {
  for (const [i, m] of TEAM.entries()) {
    const filePath = path.join(root, 'team', m.file)
    if (!fs.existsSync(filePath)) continue
    try {
      const mark = path.parse(m.file).name
      const done = await payload.count({ collection: 'media', where: { filename: { contains: mark } }, overrideAccess: true })
      if (done.totalDocs) continue
      // a fresh context per call (a shared one makes storage plugins re-use the first upload)
      const photo = await payload.create({ collection: 'media', data: { alt: m.name.ar }, filePath, overrideAccess: true, context: {} })
      const d = await payload.create({ collection: 'brokers', locale: 'ar', data: { name: m.name.ar, role: m.role.ar, sortOrder: i + 1, active: true, photo: photo.id }, overrideAccess: true, context: {} })
      await payload.update({ collection: 'brokers', id: d.id, locale: 'en', data: { name: m.name.en, role: m.role.en }, overrideAccess: true, context: {} })
      payload.logger.info(`Team: added ${m.name.en}`)
    } catch (e) {
      payload.logger.error(`Team: ${m.name.en} failed: ${(e as Error).message}`)
    }
  }
}
