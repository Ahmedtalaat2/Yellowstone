/* Demo content for previewing the design. Everything is labelled "تجريبي" and
   carries NO prices, sizes or payment figures. Delete it from the admin before launch. */
import path from 'path'
import { getPayload } from 'payload'
import config from '@payload-config'

const dir = path.resolve(process.cwd(), 'seed-media')
const para = (text: string) => ({
  type: 'paragraph', version: 1, direction: 'rtl' as const, format: '' as const, indent: 0, textFormat: 0, textStyle: '',
  children: [{ type: 'text', version: 1, text, detail: 0, format: 0, mode: 'normal' as const, style: '' }],
})
const heading = (text: string) => ({ type: 'heading', tag: 'h2', version: 1, direction: 'rtl' as const, format: '' as const, indent: 0, children: [{ type: 'text', version: 1, text, detail: 0, format: 0, mode: 'normal' as const, style: '' }] })
const rich = (...children: object[]) => ({ root: { type: 'root', version: 1, direction: 'rtl' as const, format: '' as const, indent: 0, children } }) as never

async function run() {
  const payload = await getPayload({ config })
  const email = process.env.SEED_ADMIN_EMAIL!
  const password = process.env.SEED_ADMIN_PASSWORD!
  const users = await payload.find({ collection: 'users', where: { email: { equals: email } } })
  const admin = users.docs[0] ?? (await payload.create({ collection: 'users', data: { email, password, name: 'Admin', role: 'admin' } }))

  const settings = await payload.findGlobal({ slug: 'site-settings' })
  if (!settings.heroImage) {
    const hero = await payload.create({ collection: 'media', data: { alt: 'منظر جوي لمجتمع سكني في دبي - صورة توضيحية' }, filePath: path.join(dir, 'x00.jpg') })
    await payload.updateGlobal({ slug: 'site-settings', data: { heroImage: hero.id } })
  }
  if ((await payload.count({ collection: 'projects' })).totalDocs) {
    payload.logger.info('Demo content already exists, skipping.')
    process.exit(0)
  }
  const img = async (f: string, alt: string) => (await payload.create({ collection: 'media', data: { alt }, filePath: path.join(dir, f) })).id
  const m = {
    living: await img('x03.jpg', 'صالة معيشة - صورة توضيحية'),
    dining: await img('x04.jpg', 'غرفة طعام - صورة توضيحية'),
    bed: await img('x06.jpg', 'غرفة نوم - صورة توضيحية'),
    garden: await img('x08.jpg', 'حديقة - صورة توضيحية'),
    plaza: await img('x10.jpg', 'ممشى ومحلات - صورة توضيحية'),
    hammock: await img('x11.jpg', 'مساحات خضراء - صورة توضيحية'),
    park: await img('x12.jpg', 'حديقة للعائلات - صورة توضيحية'),
    lake: await img('x13.jpg', 'بحيرة وأبراج - صورة توضيحية'),
    towers: await img('x14.jpg', 'أبراج سكنية - صورة توضيحية'),
    water: await img('x16.jpg', 'ممشى مائي - صورة توضيحية'),
    aerial: await img('x00.jpg', 'منظر جوي - صورة توضيحية'),
  }

  const areaNames: [string, string, number][] = [
    ['دبي هيلز إستيت', 'dubai-hills-estate', m.park],
    ['وسط مدينة دبي', 'downtown-dubai', m.towers],
    ['دبي مارينا', 'dubai-marina', m.water],
    ['نخلة جميرا', 'palm-jumeirah', m.lake],
    ['الخليج التجاري', 'business-bay', m.plaza],
  ]
  const areas = []
  for (const [name, slug, image] of areaNames) areas.push(await payload.create({ collection: 'areas', data: { name, slug, image, featured: true } }))

  const devs = []
  for (const [name, slug] of [['مطوّر تجريبي أ', 'demo-developer-a'], ['مطوّر تجريبي ب', 'demo-developer-b']])
    devs.push(await payload.create({ collection: 'developers', data: { name, slug } }))

  const demo = [
    { title: 'مشروع تجريبي: فلل الحدائق', slug: 'demo-garden-villas', status: 'offplan', propertyTypes: ['villa', 'townhouse'], features: ['golden-visa'], heroImage: m.living, gallery: [m.bed, m.dining, m.park, m.garden], area: 0, dev: 0 },
    { title: 'مشروع تجريبي: أبراج البحيرة', slug: 'demo-lake-towers', status: 'offplan', propertyTypes: ['apartment', 'penthouse'], features: ['waterfront'], heroImage: m.lake, gallery: [m.living, m.bed, m.water], area: 3, dev: 1 },
    { title: 'مشروع تجريبي: ريزيدنس وسط المدينة', slug: 'demo-downtown-residence', status: 'ready', propertyTypes: ['apartment'], features: ['furnished'], heroImage: m.towers, gallery: [m.dining, m.bed], area: 1, dev: 0 },
    { title: 'مشروع تجريبي: حي العائلات', slug: 'demo-family-community', status: 'offplan', propertyTypes: ['townhouse'], features: ['post-handover'], heroImage: m.hammock, gallery: [m.park, m.plaza, m.garden], area: 0, dev: 1 },
  ] as const

  for (const d of demo) {
    await payload.create({
      collection: 'projects',
      draft: false,
      data: {
        _status: 'published',
        title: d.title, slug: d.slug, status: d.status, propertyTypes: [...d.propertyTypes], features: [...d.features],
        heroImage: d.heroImage, gallery: d.gallery.map((image) => ({ image })), featured: true,
        area: areas[d.area].id, developer: devs[d.dev].id,
        summary: 'مشروع تجريبي لمعاينة شكل الموقع فقط. استبدله ببيانات المشروع الرسمية من لوحة التحكم.',
        description: rich(
          para('هذا نص تجريبي يوضّح مكان الشرح المفصّل للمشروع. عند إضافة مشروع حقيقي يُكتب هنا وصف واضح للعميل: فكرة المشروع، المطوّر، مميزات الموقع، ولمن يناسب المشروع سواء للسكن أو للاستثمار.'),
          para('الأسعار وخطة السداد والمساحات تُضاف من لوحة التحكم من البيانات الرسمية للمطوّر فقط، وتظهر تلقائياً في الصفحة والكارت.'),
        ),
        highlights: [
          { title: 'موقع مميز', text: 'يُكتب هنا من بيانات المطوّر' },
          { title: 'مرافق متكاملة', text: 'حسب البروشور الرسمي' },
          { title: 'مناسب لـ', text: 'السكن العائلي أو الاستثمار' },
        ],
        amenities: [{ name: 'حمّام سباحة' }, { name: 'نادٍ رياضي' }, { name: 'ممشى' }, { name: 'منطقة ألعاب للأطفال' }, { name: 'أمن على مدار الساعة' }],
      },
    })
  }

  const posts = [
    { title: 'دليل شراء أول عقار في دبي: الخطوات الأساسية', slug: 'first-property-dubai-guide', category: 'tips', cover: m.living, excerpt: 'مقال تجريبي يوضّح شكل صفحة المقال: من تحديد الهدف والميزانية إلى اختيار المنطقة والمطوّر وتوقيع العقد.' },
    { title: 'كيف تختار بين العقار الجاهز والعقار على الخارطة؟', slug: 'ready-vs-offplan', category: 'investment', cover: m.towers, excerpt: 'مقال تجريبي: مقارنة عملية بين الخيارين من حيث السيولة، والعائد، ووقت الاستلام.' },
    { title: 'دليل المناطق: ما الذي يميّز المجتمعات العائلية في دبي؟', slug: 'family-communities-dubai', category: 'guides', cover: m.park, excerpt: 'مقال تجريبي: المدارس، المساحات الخضراء، والخدمات اليومية التي تبحث عنها العائلات.' },
  ] as const
  for (const p of posts) {
    await payload.create({
      collection: 'posts', draft: false,
      data: {
        _status: 'published', ...p, author: admin.id, publishedAt: new Date().toISOString(),
        content: rich(
          para(`${p.excerpt}`),
          heading('عنوان فرعي داخل المقال'),
          para('هذا محتوى تجريبي لمعاينة تنسيق المقالات. اكتب مقالاتك من لوحة التحكم، وأضف الصور والعناوين والروابط للمشاريع المرتبطة لتحسين ظهور الموقع في جوجل.'),
        ),
      },
    })
  }
  payload.logger.info('Seed done.')
  process.exit(0)
}

await run().catch((e) => { console.error(e); process.exit(1) })
