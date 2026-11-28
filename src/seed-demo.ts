/**
 * بيانات تجريبية للوحة التحكم (عقارات + عملاء + زيارات).
 * تشغيل:  npx payload run src/seed-demo.ts
 * مسح:    DEMO_CLEAN=1 npx payload run src/seed-demo.ts
 * كل البيانات معلّمة: العملاء اسمهم يبدأ بـ "(تجريبي)"، والزيارات visitor يبدأ بـ demo، والعقارات refNo يبدأ بـ DEMO-.
 */
import { getPayload } from 'payload'
import config from '@payload-config'

const payload = await getPayload({ config })
const o = { overrideAccess: true as const }

async function clean() {
  await payload.delete({ collection: 'page-views', where: { visitor: { like: 'demo' } }, ...o })
  await payload.delete({ collection: 'leads', where: { name: { like: '(تجريبي)' } }, ...o })
  await payload.delete({ collection: 'properties', where: { refNo: { like: 'DEMO-' } }, ...o })
}
await clean()
if (process.env.DEMO_CLEAN) { console.log('demo data removed'); process.exit(0) }

const media = await payload.find({ collection: 'media', limit: 10, depth: 0, ...o })
const areas = await payload.find({ collection: 'areas', limit: 10, depth: 0, ...o })
const projects = await payload.find({ collection: 'projects', limit: 20, depth: 0, select: { slug: true }, ...o })
const img = (i: number) => (media.docs[i % media.docs.length] as any).id
const area = (i: number) => (areas.docs.length ? (areas.docs[i % areas.docs.length] as any).id : undefined)

const props = [
  { title: 'شقة غرفتين بإطلالة على المارينا', purpose: 'sale', completion: 'ready', type: 'apartment', price: 2350000, size: 1280, bedrooms: 2, bathrooms: 3, availability: 'available' },
  { title: 'فيلا 4 غرف مع حديقة خاصة', purpose: 'sale', completion: 'offplan', type: 'villa', price: 6900000, size: 4100, bedrooms: 4, bathrooms: 5, availability: 'reserved' },
  { title: 'استوديو مفروش قريب من المترو', purpose: 'rent', completion: 'ready', type: 'studio', price: 72000, size: 480, bedrooms: 0, bathrooms: 1, availability: 'available' },
  { title: 'تاون هاوس 3 غرف في مجتمع هادئ', purpose: 'sale', completion: 'ready', type: 'townhouse', price: 3450000, size: 2300, bedrooms: 3, bathrooms: 4, availability: 'sold' },
] as const
const propIds: number[] = []
for (const [i, p] of props.entries()) {
  const d = await payload.create({ collection: 'properties', data: { ...p, slug: `demo-property-${i + 1}`, refNo: `DEMO-${101 + i}`, heroImage: img(i), area: area(i), summary: 'عقار تجريبي للعرض فقط.', _status: 'published', featured: i === 0 } as any, ...o })
  propIds.push(d.id as number)
}

const people = ['أحمد سالم', 'سارة المنصوري', 'محمد خان', 'ليلى حداد', 'عمر الشامسي', 'نورا يوسف', 'خالد العتيبي', 'ريم عبدالله', 'يوسف رضا', 'هند الكعبي']
const statuses = ['new', 'new', 'new', 'contacted', 'contacted', 'interested', 'viewing', 'won', 'lost', 'interested']
const services = ['buy', 'invest', 'rent', 'buy', 'sell', 'invest', 'buy', 'buy', 'rent', 'manage']
const sources = ['website', 'viewing', 'whatsapp', 'brochure', 'website', 'instagram', 'viewing', 'website', 'whatsapp', 'recommendations']
for (const [i, n] of people.entries()) {
  await payload.create({
    collection: 'leads', ...o,
    data: {
      name: `(تجريبي) ${n}`, phone: `+97150000${String(1000 + i)}`, service: services[i], source: sources[i], leadStatus: statuses[i],
      project: projects.docs.length ? (projects.docs[i % projects.docs.length] as any).id : undefined,
      property: i % 3 === 0 ? propIds[i % propIds.length] : undefined,
      message: 'طلب تجريبي للعرض فقط.', notes: 'بيانات تجريبية',
    } as any,
  })
}

// زيارات تجريبية على 35 يوم
const dubai = (t: number) => new Date(t + 4 * 3600e3).toISOString().slice(0, 10)
const pages = ['/', '/projects', '/developers', '/contact', '/blog', '/areas']
const srcs = ['google', 'google', 'google', 'direct', 'direct', 'instagram', 'whatsapp', 'facebook', 'tiktok', 'other']
let seed = 7
const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280)
const rows: any[] = []
for (let d = 34; d >= 0; d--) {
  const day = dubai(Date.now() - d * 86400e3)
  const visitors = Math.round(22 + 14 * Math.sin(d / 4) + rnd() * 18 + (34 - d) * 0.6)
  for (let v = 0; v < visitors; v++) {
    const visitor = `demo${d}x${v}`
    const source = srcs[Math.floor(rnd() * srcs.length)]
    const device = rnd() < 0.68 ? 'mobile' : 'desktop'
    const n = 1 + Math.floor(rnd() * 3)
    for (let k = 0; k < n; k++) {
      const proj = projects.docs.length && rnd() < 0.45 ? (projects.docs[Math.floor(rnd() * projects.docs.length)] as any) : null
      const path = proj ? `/projects/${proj.slug}` : pages[Math.floor(rnd() * pages.length)]
      rows.push({ path, kind: proj ? 'project' : path === '/' ? 'home' : 'page', refId: proj?.id, lang: rnd() < 0.8 ? 'ar' : 'en', source: k === 0 ? source : 'internal', visitor, day, device })
    }
  }
}
for (const r of rows) await payload.create({ collection: 'page-views', data: r, ...o })
console.log(`demo: ${props.length} properties, ${people.length} leads, ${rows.length} views`)
process.exit(0)
