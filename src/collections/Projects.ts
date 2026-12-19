import { allow, clientIp, tooMany } from '../lib/security'
import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { propertyTypeOptions } from '../lib/options'
import { adminOnly, canSection, devOf, hiddenUnlessDev, listingRead, listingWrite } from '../access'
import { seoFields, slugField } from '../lib/slug'
import { listingAfterChange, listingBeforeChange } from '../lib/listingRules'
import { devListingAfterChange } from '../lib/devRequests'

export { propertyTypeOptions }

export const categoryOptions = [
  { label: { ar: 'سكني', en: 'Residential' }, value: 'residential' },
  { label: { ar: 'تجاري', en: 'Commercial' }, value: 'commercial' },
]

/** Hidden map pin, filled from the Google Maps link. */
export const pinFields = [
  { name: 'lat', type: 'number', admin: { hidden: true } },
  { name: 'lng', type: 'number', admin: { hidden: true } },
] as const

export const permitField = {
  name: 'permitNumber',
  type: 'text',
  label: { ar: 'رقم التصريح (تراخيصي)', en: 'Trakheesi permit no.' },
  admin: { description: { ar: 'لازم قبل النشر. العميل يتأكد منه بخدمة مضمون.', en: 'Required to publish.' } },
} as const

export const mapsLinkField = {
  name: 'mapsLink',
  type: 'text',
  label: { ar: 'لينك الخريطة (Google Maps)', en: 'Google Maps link' },
  admin: { description: { ar: 'الصق اللينك من زرار «مشاركة» في خرائط جوجل. الخريطة بتظهر جوه صفحتنا.', en: 'Paste the share link. The map shows inside our page.' } },
} as const

export const statusOptions = [
  { label: { ar: 'على الخارطة', en: 'Off-plan' }, value: 'offplan' },
  { label: { ar: 'جاهز للسكن', en: 'Ready' }, value: 'ready' },
  { label: { ar: 'قيد الإطلاق', en: 'Upcoming' }, value: 'upcoming' },
  { label: { ar: 'للإيجار', en: 'For rent' }, value: 'rent' },
]

export const featureOptions = [
  { label: { ar: 'خطة دفع بعد الاستلام', en: 'Post-handover plan' }, value: 'post-handover' },
  { label: { ar: 'مؤهل للإقامة الذهبية', en: 'Golden Visa eligible' }, value: 'golden-visa' },
  { label: { ar: 'على البحر', en: 'Waterfront' }, value: 'waterfront' },
  { label: { ar: 'فاخر', en: 'Luxury' }, value: 'luxury' },
  { label: { ar: 'مفروش', en: 'Furnished' }, value: 'furnished' },
  { label: { ar: 'فري هولد', en: 'Freehold' }, value: 'freehold' },
]

export const Projects: CollectionConfig = {
  slug: 'projects',
  hooks: { ...refreshSite, beforeChange: [listingBeforeChange('project')], afterChange: [...refreshSite.afterChange, listingAfterChange('project'), devListingAfterChange('project')] },
  labels: { singular: { ar: 'مشروع', en: 'Project' }, plural: { ar: 'المشاريع', en: 'Projects' } },
  admin: {
    hidden: hiddenUnlessDev('projects'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'area', 'developer', 'featured', '_status', 'updatedAt'],
    components: { views: { list: { Component: '/components/admin/ProjectsList#ProjectsList' } } },
    group: { ar: 'المحتوى', en: 'Content' },
    listSearchableFields: ['title', 'summary'],
    preview: (doc) => `/projects/${doc?.slug ?? ''}`,
  },
  versions: { drafts: true },
  endpoints: [
    {
      // POST /api/projects/from-brochure (multipart: file=PDF) → staff only; AI reads the brochure and makes a DRAFT project
      path: '/from-brochure',
      method: 'post',
      handler: async (req) => {
        if (!canSection('projects')({ req } as never)) return Response.json({ error: 'forbidden' }, { status: 403 })
        if (!process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_AUTH_TOKEN) return Response.json({ error: 'الميزة دي محتاجة مفتاح Anthropic API في إعدادات السيرفر (ANTHROPIC_API_KEY).' }, { status: 503 })
        const form = await req.formData?.().catch(() => null)
        const file = form?.get('file')
        if (!file || typeof file === 'string' || file.type !== 'application/pdf') return Response.json({ error: 'ارفع ملف PDF.' }, { status: 400 })
        if (file.size > 25 * 1024 * 1024) return Response.json({ error: 'الملف أكبر من 25 ميجا.' }, { status: 400 })
        try {
          const { draftFromBrochure } = await import('../lib/brochure')
          const out = await draftFromBrochure(req, Buffer.from(await file.arrayBuffer()))
          return Response.json({ ok: true, ...out })
        } catch (e) {
          console.error('[brochure]', e)
          return Response.json({ error: (e as Error).message || 'حصلت مشكلة في قراءة البروشور.' }, { status: 500 })
        }
      },
    },
    {
      // GET /api/projects/likes?ids=1,2,3 → { "1": 5, "2": 0 }
      path: '/likes',
      method: 'get',
      handler: async (req) => {
        const ids = String(req.searchParams.get('ids') || '').split(',').map((x) => Number(x)).filter((n) => Number.isInteger(n) && n > 0).slice(0, 50)
        if (!ids.length) return Response.json({})
        const res = await req.payload.find({ collection: 'projects', where: { id: { in: ids } }, limit: ids.length, depth: 0, pagination: false, select: { likes: true }, overrideAccess: false, req })
        return Response.json(Object.fromEntries(res.docs.map((d) => [String(d.id), (d as { likes?: number }).likes || 0])), { headers: { 'Cache-Control': 'no-store' } })
      },
    },
    {
      // POST /api/projects/:id/like  body { on: boolean } → { likes }
      path: '/:id/like',
      method: 'post',
      handler: async (req) => {
        if (!allow('like', clientIp(req), 30, 60 * 1000)) return tooMany()
        const id = Number(req.routeParams?.id)
        if (!Number.isInteger(id) || id <= 0) return Response.json({ error: 'bad id' }, { status: 400 })
        let on = true
        try { on = Boolean((await req.json?.())?.on) } catch {}
        const doc = await req.payload.findByID({ collection: 'projects', id, depth: 0, overrideAccess: false, req, disableErrors: true })
        if (!doc) return Response.json({ error: 'not found' }, { status: 404 })
        const likes = Math.max(0, ((doc as { likes?: number }).likes || 0) + (on ? 1 : -1))
        // direct DB write: no new version, no hooks, admin edits can't overwrite it (field is read-only)
        await req.payload.db.updateOne({ collection: 'projects', id, data: { likes }, req })
        return Response.json({ likes })
      },
    },
  ],
  access: {
    create: listingWrite('projects'),
    update: listingWrite('projects'),
    delete: adminOnly,
    read: listingRead,
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { ar: 'الأساسيات', en: 'Basics' },
          fields: [
            { name: 'aiNotice', type: 'ui', admin: { condition: (d) => Array.isArray(d?.aiFilled) && d.aiFilled.length > 0 && !d?.aiReviewed, components: { Field: '/components/admin/AiNotice#AiNotice' } } },
            { name: 'title', type: 'text', required: true, localized: true, label: { ar: 'اسم المشروع', en: 'Project name' } },
            {
              type: 'row',
              fields: [
                { name: 'developer', type: 'relationship', relationTo: 'developers', filterOptions: ({ req }) => (devOf(req.user) ? { id: { equals: devOf(req.user) } } : true), label: { ar: 'المطوّر', en: 'Developer' } },
                { name: 'area', type: 'relationship', relationTo: 'areas', label: { ar: 'المنطقة', en: 'Area' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'status', type: 'select', enumName: 'enum_projects_build_status', required: true, defaultValue: 'offplan', options: statusOptions, label: { ar: 'الحالة', en: 'Status' } },
                { name: 'category', type: 'select', defaultValue: 'residential', options: categoryOptions, label: { ar: 'سكني أو تجاري', en: 'Category' } },
                { name: 'propertyTypes', type: 'select', hasMany: true, options: propertyTypeOptions, label: { ar: 'أنواع الوحدات', en: 'Property types' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'startingPrice', type: 'number', min: 0, label: { ar: 'السعر يبدأ من (درهم)', en: 'Starting price (AED)' }, admin: { description: { ar: 'سيبه فاضي لو السعر عند الطلب', en: 'Leave empty for price on request' } } },
                { name: 'handover', type: 'text', localized: true, label: { ar: 'التسليم', en: 'Handover' }, admin: { placeholder: 'Q4 2027' } },
                { name: 'completionPercent', type: 'number', min: 0, max: 100, label: { ar: 'نسبة الإنجاز %', en: 'Completion %' }, admin: { condition: (d) => d?.status !== 'ready', description: { ar: 'من دائرة الأراضي أو المطور', en: 'From DLD or the developer' } } },
              ],
            },
            { type: 'row', fields: [permitField as any, mapsLinkField as any] },
            ...(pinFields as any),
            {
              type: 'row',
              fields: [
                { name: 'bedroomsMin', type: 'number', min: 0, label: { ar: 'غرف من', en: 'Beds from' }, admin: { description: { ar: '0 = استوديو', en: '0 = studio' } } },
                { name: 'bedroomsMax', type: 'number', min: 0, label: { ar: 'غرف إلى', en: 'Beds to' } },
                { name: 'sizeFrom', type: 'number', min: 0, label: { ar: 'مساحة من (قدم²)', en: 'Size from (sqft)' } },
                { name: 'sizeTo', type: 'number', min: 0, label: { ar: 'مساحة إلى (قدم²)', en: 'Size to (sqft)' } },
              ],
            },
            { name: 'features', type: 'select', hasMany: true, options: featureOptions, label: { ar: 'مميزات للفلترة', en: 'Filter features' } },
            { name: 'summary', type: 'textarea', localized: true, label: { ar: 'وصف قصير (بيظهر في الكارت)', en: 'Short summary' }, maxLength: 220 },
            { name: 'heroImage', type: 'upload', relationTo: 'media', required: true, label: { ar: 'الصورة الرئيسية', en: 'Main image' } },
          ],
        },
        {
          label: { ar: 'الصور والملفات', en: 'Media' },
          fields: [
            {
              name: 'gallery',
              type: 'array',
              label: { ar: 'معرض الصور', en: 'Gallery' },
              labels: { singular: { ar: 'صورة', en: 'Image' }, plural: { ar: 'صور', en: 'Images' } },
              fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
            },
            { name: 'videoUrl', type: 'text', label: { ar: 'لينك فيديو (يوتيوب / فيميو / إنستجرام)', en: 'Video URL' } },
            { name: 'brochure', type: 'upload', relationTo: 'media', label: { ar: 'البروشور PDF', en: 'Brochure PDF' } },
            {
              name: 'floorPlans',
              type: 'array',
              label: { ar: 'المساقط', en: 'Floor plans' },
              fields: [
                { name: 'label', type: 'text', localized: true, label: { ar: 'الاسم (مثلاً: غرفتين نوم)', en: 'Label' } },
                { name: 'image', type: 'upload', relationTo: 'media', required: true },
              ],
            },
          ],
        },
        {
          label: { ar: 'الشرح والمميزات', en: 'Details' },
          fields: [
            { name: 'description', type: 'richText', localized: true, label: { ar: 'الشرح المفصل', en: 'Full description' } },
            {
              name: 'highlights',
              type: 'array',
              label: { ar: 'نقاط مميزة', en: 'Highlights' },
              maxRows: 6,
              fields: [
                { name: 'title', type: 'text', localized: true, required: true, label: { ar: 'العنوان', en: 'Title' } },
                { name: 'text', type: 'text', localized: true, label: { ar: 'التفاصيل', en: 'Text' } },
              ],
            },
            {
              name: 'amenities',
              type: 'array',
              label: { ar: 'المرافق', en: 'Amenities' },
              fields: [{ name: 'name', type: 'text', localized: true, required: true, label: { ar: 'المرفق', en: 'Amenity' } }],
            },
          ],
        },
        {
          label: { ar: 'خطة الدفع والوحدات', en: 'Payment & units' },
          fields: [
            {
              name: 'paymentPlan',
              type: 'array',
              label: { ar: 'خطة الدفع', en: 'Payment plan' },
              admin: { description: { ar: 'من المطوّر الرسمي بس. مثال: 20% عند الحجز', en: 'Official developer plan only' } },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', localized: true, required: true, label: { ar: 'المرحلة', en: 'Milestone' } },
                    { name: 'percent', type: 'number', min: 0, max: 100, required: true, label: { ar: 'النسبة %', en: 'Percent' } },
                  ],
                },
              ],
            },
            {
              name: 'units',
              type: 'array',
              label: { ar: 'الوحدات المتاحة', en: 'Units' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'type', type: 'select', options: propertyTypeOptions, label: { ar: 'النوع', en: 'Type' } },
                    { name: 'bedrooms', type: 'number', min: 0, label: { ar: 'الغرف', en: 'Beds' } },
                    { name: 'size', type: 'number', label: { ar: 'المساحة قدم²', en: 'Size sqft' } },
                    { name: 'price', type: 'number', label: { ar: 'السعر يبدأ من', en: 'Price from' } },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: { ar: 'الموقع', en: 'Location' },
          fields: [
            { name: 'address', type: 'text', localized: true, label: { ar: 'العنوان', en: 'Address' } },
            { name: 'mapEmbedUrl', type: 'text', label: { ar: 'لينك خريطة جوجل (Embed)', en: 'Google Maps embed URL' } },
            {
              name: 'nearby',
              type: 'array',
              label: { ar: 'أماكن قريبة', en: 'Nearby' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'place', type: 'text', localized: true, required: true, label: { ar: 'المكان', en: 'Place' } },
                    { name: 'minutes', type: 'number', label: { ar: 'دقايق بالعربية', en: 'Minutes by car' } },
                  ],
                },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [seoFields] },
      ],
    },
    slugField('title'),
    { name: 'devDelete', type: 'ui', admin: { position: 'sidebar', components: { Field: '/components/admin/DevDeleteRequest#DevDeleteRequest' } } },
    { name: 'featured', type: 'checkbox', label: { ar: 'مشروع مميز', en: 'Featured' }, admin: { position: 'sidebar', description: { ar: 'لو متعلّم يظهر في الرئيسية الأول، ولو لا يظهر حسب الأحدث', en: 'Ticked = shown first on the home page; otherwise by newest' } } },
    { name: 'aiFilled', type: 'json', admin: { hidden: true } },
    { name: 'aiReviewed', type: 'checkbox', defaultValue: false, label: { ar: 'راجعت البيانات اللي ملاها الذكاء الاصطناعي', en: 'I reviewed the AI-filled data' }, admin: { position: 'sidebar', condition: (d) => Array.isArray(d?.aiFilled) && d.aiFilled.length > 0 } },
    { name: 'likes', type: 'number', defaultValue: 0, min: 0, label: { ar: 'عدد الإعجابات ❤', en: 'Likes' }, access: { create: () => false, update: () => false }, admin: { position: 'sidebar', readOnly: true, description: { ar: 'بيزيد تلقائياً لما زائر يدوس القلب على كارت المشروع', en: 'Counted from visitors tapping the heart' } } },
    { name: 'rating', type: 'number', min: 1, max: 5, label: { ar: 'تقييم المشروع (من 5)', en: 'Rating (out of 5)' }, admin: { position: 'sidebar', step: 0.5, description: { ar: 'من 1 لـ 5، وينفع نص نجمة (مثلاً 4.5). سيبه فاضي لو مش عايز نجوم على الكارت', en: '1–5, halves allowed. Leave empty to hide stars.' } } },
    { name: 'sortOrder', type: 'number', defaultValue: 0, label: { ar: 'الترتيب', en: 'Sort order' }, admin: { position: 'sidebar' } },
  ],
}
