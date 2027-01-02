import { allow, clientIp, tooMany } from '../lib/security'
import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { propertyTypeOptions } from '../lib/options'
import { adminOnly, canSection, devOf, hiddenUnlessDev, listingRead, listingWrite } from '../access'
import { seoFieldsEn, slugField } from '../lib/slug'
import { listingAfterChange, listingBeforeChange } from '../lib/listingRules'
import { devListingAfterChange } from '../lib/devRequests'
import { englishSync } from '../lib/enSync'
import { arCard, enCard, enText } from '../lib/langCards'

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
} as const

export const mapsLinkField = {
  name: 'mapsLink',
  type: 'text',
  label: { ar: 'لينك الخريطة (Google Maps)', en: 'Google Maps link' },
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

const en = englishSync('projects', { title: 'titleEn', summary: 'summaryEn', description: 'descriptionEn', address: 'addressEn', handover: 'handoverEn', 'seo.metaTitle': 'seo.metaTitleEn', 'seo.metaDescription': 'seo.metaDescriptionEn' }, [
  { name: 'paymentPlan', fields: { label: 'labelEn' } },
  { name: 'highlights', fields: { title: 'titleEn', text: 'textEn' } },
  { name: 'floorPlans', fields: { label: 'labelEn' } },
  { name: 'amenities', fields: { name: 'nameEn' } },
  { name: 'nearby', fields: { place: 'placeEn' } },
])

export const Projects: CollectionConfig = {
  slug: 'projects',
  hooks: { ...refreshSite, beforeChange: [listingBeforeChange('project'), en.beforeChange], afterChange: [...refreshSite.afterChange, listingAfterChange('project'), devListingAfterChange('project'), en.afterChange] },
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
            {
              type: 'row',
              fields: [
                { name: 'developer', type: 'relationship', relationTo: 'developers', filterOptions: ({ req }) => (devOf(req.user) ? { id: { equals: devOf(req.user) } } : true), label: { ar: 'المطوّر', en: 'Developer' } },
                { name: 'area', type: 'relationship', relationTo: 'areas', label: { ar: 'المنطقة', en: 'Area' } },
                { name: 'status', type: 'select', enumName: 'enum_projects_build_status', required: true, defaultValue: 'offplan', options: statusOptions, label: { ar: 'الحالة', en: 'Status' } },
                { name: 'category', type: 'select', defaultValue: 'residential', options: categoryOptions, label: { ar: 'سكني أو تجاري', en: 'Category' } },
                permitField as any,
                { name: 'sortOrder', type: 'number', defaultValue: 0, label: { ar: 'الترتيب', en: 'Sort order' } },
              ],
            },
            { name: 'propertyTypes', type: 'select', hasMany: true, options: propertyTypeOptions, label: { ar: 'أنواع الوحدات', en: 'Property types' }, admin: { className: 'ys-wide' } },
            { name: 'features', type: 'select', hasMany: true, options: featureOptions, label: { ar: 'مميزات للفلترة', en: 'Filter features' }, admin: { className: 'ys-wide' } },
            {
              type: 'row',
              fields: [
                { name: 'rating', type: 'number', min: 1, max: 5, label: { ar: 'تقييم المشروع (من 5)', en: 'Rating (out of 5)' }, admin: { step: 0.5 } },
                { name: 'likes', type: 'number', defaultValue: 0, min: 0, label: { ar: 'عدد الإعجابات ❤', en: 'Likes' }, access: { create: () => false, update: () => false }, admin: { readOnly: true } },
              ],
            },
            { name: 'featured', type: 'checkbox', label: { ar: 'مشروع مميز', en: 'Featured' } },
            { name: 'aiReviewed', type: 'checkbox', defaultValue: false, label: { ar: 'راجعت البيانات اللي ملاها الذكاء الاصطناعي', en: 'I reviewed the AI-filled data' }, admin: { condition: (d) => Array.isArray(d?.aiFilled) && d.aiFilled.length > 0 } },
            { name: 'aiFilled', type: 'json', admin: { hidden: true } },
            { name: 'devDelete', type: 'ui', admin: { components: { Field: '/components/admin/DevDeleteRequest#DevDeleteRequest' } } },
          ],
        },
        {
          label: { ar: 'السعر والتسليم', en: 'Price & handover' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'startingPrice', type: 'number', min: 0, label: { ar: 'السعر يبدأ من (درهم)', en: 'Starting price (AED)' } },
                { name: 'handover', type: 'text', localized: true, label: { ar: 'التسليم بالعربي', en: 'Handover (Arabic)' }, admin: { placeholder: 'Q4 2027' } },
                { name: 'handoverEn', type: 'text', label: { ar: 'التسليم بالإنجليزي', en: 'Handover (English)' }, admin: { className: 'ys-ltr', placeholder: 'Q4 2027' } },
                { name: 'completionPercent', type: 'number', min: 0, max: 100, label: { ar: 'نسبة الإنجاز %', en: 'Completion %' }, admin: { condition: (d) => d?.status !== 'ready' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'bedroomsMin', type: 'number', min: 0, label: { ar: 'غرف من', en: 'Beds from' } },
                { name: 'bedroomsMax', type: 'number', min: 0, label: { ar: 'غرف إلى', en: 'Beds to' } },
                { name: 'sizeFrom', type: 'number', min: 0, label: { ar: 'مساحة من (قدم²)', en: 'Size from (sqft)' } },
                { name: 'sizeTo', type: 'number', min: 0, label: { ar: 'مساحة إلى (قدم²)', en: 'Size to (sqft)' } },
              ],
            },
            {
              name: 'paymentPlan',
              type: 'array',
              label: { ar: 'خطة الدفع', en: 'Payment plan' },
              labels: { singular: { ar: 'مرحلة', en: 'Milestone' }, plural: { ar: 'مراحل', en: 'Milestones' } },
              admin: { className: 'ys-pairs ys-three' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', localized: true, required: true, label: { ar: 'المرحلة بالعربي', en: 'Milestone (Arabic)' }, admin: { placeholder: 'مثلاً: عند الحجز' } },
                    enText('labelEn', 'e.g. On booking'),
                    { name: 'percent', type: 'number', min: 0, max: 100, required: true, label: { ar: 'النسبة %', en: 'Percent' } },
                  ],
                },
              ],
            },
            {
              name: 'units',
              type: 'array',
              label: { ar: 'الوحدات المتاحة', en: 'Units' },
              labels: { singular: { ar: 'وحدة', en: 'Unit' }, plural: { ar: 'وحدات', en: 'Units' } },
              admin: { className: 'ys-pairs ys-four' },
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
          label: { ar: 'العنوان والوصف', en: 'Title & description' },
          fields: [
            arCard([
              { name: 'title', type: 'text', required: true, localized: true, label: { ar: 'اسم المشروع', en: 'Project name (Arabic)' } },
              { name: 'summary', type: 'textarea', localized: true, maxLength: 220, label: { ar: 'وصف قصير (بيظهر في الكارت)', en: 'Short summary (Arabic)' } },
              { name: 'description', type: 'richText', localized: true, label: { ar: 'الشرح المفصل', en: 'Full description (Arabic)' } },
            ]),
            enCard([
              { name: 'titleEn', type: 'text', label: 'Project name' },
              { name: 'summaryEn', type: 'textarea', maxLength: 220, label: 'Short summary' },
              { name: 'descriptionEn', type: 'richText', label: 'Full description' },
            ]),
            {
              name: 'highlights',
              type: 'array',
              label: { ar: 'نقاط مميزة', en: 'Highlights' },
              labels: { singular: { ar: 'نقطة', en: 'Highlight' }, plural: { ar: 'نقاط', en: 'Highlights' } },
              maxRows: 6,
              admin: { className: 'ys-pairs' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'title', type: 'text', localized: true, required: true, label: { ar: 'العنوان بالعربي', en: 'Title (Arabic)' } },
                    { ...(enText('titleEn') as any), label: 'Title' },
                    { name: 'text', type: 'text', localized: true, label: { ar: 'التفاصيل بالعربي', en: 'Text (Arabic)' } },
                    { ...(enText('textEn') as any), label: 'Text' },
                  ],
                },
              ],
            },
          ],
        },
        {
          label: { ar: 'الصور والملفات', en: 'Media' },
          fields: [
            { name: 'heroImage', type: 'upload', relationTo: 'media', required: true, label: { ar: 'الصورة الرئيسية', en: 'Main image' } },
            {
              name: 'gallery',
              type: 'array',
              label: { ar: 'معرض الصور', en: 'Gallery' },
              labels: { singular: { ar: 'صورة', en: 'Image' }, plural: { ar: 'صور', en: 'Images' } },
              fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true, label: { ar: 'الصورة', en: 'Image' } }],
            },
            {
              name: 'floorPlans',
              type: 'array',
              label: { ar: 'المساقط', en: 'Floor plans' },
              labels: { singular: { ar: 'مسقط', en: 'Floor plan' }, plural: { ar: 'مساقط', en: 'Floor plans' } },
              admin: { className: 'ys-pairs' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'label', type: 'text', localized: true, label: { ar: 'الاسم بالعربي (مثلاً: غرفتين نوم)', en: 'Label (Arabic)' } },
                    enText('labelEn', 'e.g. 2 bedrooms'),
                  ],
                },
                { name: 'image', type: 'upload', relationTo: 'media', required: true, label: { ar: 'الصورة', en: 'Image' } },
              ],
            },
            { name: 'brochure', type: 'upload', relationTo: 'media', label: { ar: 'البروشور PDF', en: 'Brochure PDF' } },
            { name: 'videoUrl', type: 'text', label: { ar: 'لينك فيديو (يوتيوب / فيميو / إنستجرام)', en: 'Video URL' }, admin: { className: 'ys-wide' } },
          ],
        },
        {
          label: { ar: 'المرافق والمكان', en: 'Amenities & location' },
          fields: [
            {
              name: 'amenities',
              type: 'array',
              label: { ar: 'المرافق', en: 'Amenities' },
              labels: { singular: { ar: 'مرفق', en: 'Amenity' }, plural: { ar: 'مرافق', en: 'Amenities' } },
              admin: { className: 'ys-pairs' },
              fields: [{ type: 'row', fields: [
                { name: 'name', type: 'text', localized: true, required: true, label: { ar: 'بالعربي', en: 'Arabic' }, admin: { placeholder: 'مثلاً: حمام سباحة' } },
                enText('nameEn', 'e.g. Swimming pool'),
              ] }],
            },
            { ...(mapsLinkField as any), admin: { className: 'ys-wide' } },
            ...(pinFields as any),
            {
              type: 'row',
              fields: [
                { name: 'address', type: 'text', localized: true, label: { ar: 'العنوان بالعربي', en: 'Address (Arabic)' } },
                { name: 'addressEn', type: 'text', label: { ar: 'العنوان بالإنجليزي', en: 'Address (English)' }, admin: { className: 'ys-ltr' } },
              ],
            },
            { name: 'mapEmbedUrl', type: 'text', label: { ar: 'لينك خريطة جوجل (Embed)', en: 'Google Maps embed URL' }, admin: { className: 'ys-wide' } },
            {
              name: 'nearby',
              type: 'array',
              label: { ar: 'أماكن قريبة', en: 'Nearby' },
              labels: { singular: { ar: 'مكان', en: 'Place' }, plural: { ar: 'أماكن', en: 'Places' } },
              admin: { className: 'ys-pairs ys-three' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'place', type: 'text', localized: true, required: true, label: { ar: 'بالعربي', en: 'Arabic' } },
                    enText('placeEn'),
                    { name: 'minutes', type: 'number', label: { ar: 'دقايق بالعربية', en: 'Minutes by car' } },
                  ],
                },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [{ ...slugField('title'), admin: {} } as any, seoFieldsEn] },
      ],
    },
  ],
}
