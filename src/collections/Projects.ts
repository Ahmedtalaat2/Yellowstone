import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, hiddenUnless } from '../access'
import { seoFields, slugField } from '../lib/slug'

export const propertyTypeOptions = [
  { label: { ar: 'شقة', en: 'Apartment' }, value: 'apartment' },
  { label: { ar: 'فيلا', en: 'Villa' }, value: 'villa' },
  { label: { ar: 'تاون هاوس', en: 'Townhouse' }, value: 'townhouse' },
  { label: { ar: 'بنتهاوس', en: 'Penthouse' }, value: 'penthouse' },
  { label: { ar: 'استوديو', en: 'Studio' }, value: 'studio' },
  { label: { ar: 'تجاري / مكاتب', en: 'Commercial' }, value: 'commercial' },
]

export const statusOptions = [
  { label: { ar: 'على الخارطة', en: 'Off-plan' }, value: 'offplan' },
  { label: { ar: 'جاهز للسكن', en: 'Ready' }, value: 'ready' },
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
  labels: { singular: { ar: 'مشروع', en: 'Project' }, plural: { ar: 'المشاريع', en: 'Projects' } },
  admin: {
    hidden: hiddenUnless('projects'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'status', 'area', 'developer', 'featured', '_status', 'updatedAt'],
    group: { ar: 'المحتوى', en: 'Content' },
    listSearchableFields: ['title', 'summary'],
    preview: (doc) => `/projects/${doc?.slug ?? ''}`,
  },
  versions: { drafts: true },
  access: {
    create: canSection('projects'),
    update: canSection('projects'),
    delete: adminOnly,
    read: ({ req }) => (req.user ? true : { _status: { equals: 'published' } }),
  },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { ar: 'الأساسيات', en: 'Basics' },
          fields: [
            { name: 'title', type: 'text', required: true, localized: true, label: { ar: 'اسم المشروع', en: 'Project name' } },
            {
              type: 'row',
              fields: [
                { name: 'developer', type: 'relationship', relationTo: 'developers', label: { ar: 'المطوّر', en: 'Developer' } },
                { name: 'area', type: 'relationship', relationTo: 'areas', label: { ar: 'المنطقة', en: 'Area' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'status', type: 'select', required: true, defaultValue: 'offplan', options: statusOptions, label: { ar: 'الحالة', en: 'Status' } },
                { name: 'propertyTypes', type: 'select', hasMany: true, options: propertyTypeOptions, label: { ar: 'أنواع الوحدات', en: 'Property types' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'startingPrice', type: 'number', min: 0, label: { ar: 'السعر يبدأ من (درهم)', en: 'Starting price (AED)' }, admin: { description: { ar: 'سيبه فاضي لو السعر عند الطلب', en: 'Leave empty for price on request' } } },
                { name: 'handover', type: 'text', localized: true, label: { ar: 'التسليم', en: 'Handover' }, admin: { placeholder: 'Q4 2027' } },
              ],
            },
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
    { name: 'featured', type: 'checkbox', label: { ar: 'مشروع مميز (يظهر في الرئيسية)', en: 'Featured' }, admin: { position: 'sidebar' } },
    { name: 'rating', type: 'number', min: 1, max: 5, label: { ar: 'تقييم المشروع (من 5)', en: 'Rating (out of 5)' }, admin: { position: 'sidebar', step: 0.5, description: { ar: 'من 1 لـ 5، وينفع نص نجمة (مثلاً 4.5). سيبه فاضي لو مش عايز نجوم على الكارت', en: '1–5, halves allowed. Leave empty to hide stars.' } } },
    { name: 'sortOrder', type: 'number', defaultValue: 0, label: { ar: 'الترتيب', en: 'Sort order' }, admin: { position: 'sidebar' } },
  ],
}
