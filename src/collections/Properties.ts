import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, devOf, hiddenUnlessDev, listingRead, listingWrite } from '../access'
import { seoFields, slugField } from '../lib/slug'
import { categoryOptions, mapsLinkField, permitField, pinFields, propertyTypeOptions } from './Projects'
import { listingAfterChange, listingBeforeChange } from '../lib/listingRules'
import { devListingAfterChange } from '../lib/devRequests'

export const purposeOptions = [
  { label: { ar: 'للبيع', en: 'For sale' }, value: 'sale' },
  { label: { ar: 'للإيجار', en: 'For rent' }, value: 'rent' },
]
export const completionOptions = [
  { label: { ar: 'جاهز', en: 'Ready' }, value: 'ready' },
  { label: { ar: 'على الخارطة', en: 'Off-plan' }, value: 'offplan' },
]
export const availabilityOptions = [
  { label: { ar: 'متاح', en: 'Available' }, value: 'available' },
  { label: { ar: 'محجوز', en: 'Reserved' }, value: 'reserved' },
  { label: { ar: 'تم البيع', en: 'Sold' }, value: 'sold' },
  { label: { ar: 'تم التأجير', en: 'Rented' }, value: 'rented' },
]

/** Single units (an apartment, a villa...) — separate from whole projects, optionally linked to one. */
export const Properties: CollectionConfig = {
  slug: 'properties',
  hooks: { ...refreshSite, beforeChange: [listingBeforeChange('property')], afterChange: [...refreshSite.afterChange, listingAfterChange('property'), devListingAfterChange('property')] },
  labels: { singular: { ar: 'وحدة', en: 'Unit' }, plural: { ar: 'الوحدات', en: 'Units' } },
  admin: {
    hidden: hiddenUnlessDev('projects'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'purpose', 'type', 'area', 'price', 'availability', '_status'],
    group: { ar: 'المحتوى', en: 'Content' },
    components: { views: { list: { Component: '/components/admin/UnitsList#UnitsList' } } },
    listSearchableFields: ['title', 'refNo'],
    description: { ar: 'الوحدات الفردية (شقة، فيلا...) للبيع أو الإيجار. ممكن تربط الوحدة بمشروع لو تبعه.', en: 'Single units for sale or rent.' },
  },
  versions: { drafts: true },
  access: {
    create: listingWrite('projects', 'properties'),
    update: listingWrite('projects', 'properties'),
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
            { name: 'title', type: 'text', required: true, localized: true, label: { ar: 'اسم الوحدة', en: 'Title' }, admin: { placeholder: 'مثلاً: شقة غرفتين بإطلالة على المارينا' } },
            {
              type: 'row',
              fields: [
                { name: 'purpose', type: 'select', required: true, defaultValue: 'sale', options: purposeOptions, label: { ar: 'بيع أو إيجار', en: 'Purpose' } },
                { name: 'completion', type: 'select', required: true, defaultValue: 'ready', options: completionOptions, label: { ar: 'جاهز أو على الخارطة', en: 'Completion' } },
                { name: 'type', type: 'select', required: true, defaultValue: 'apartment', options: propertyTypeOptions, label: { ar: 'نوع الوحدة', en: 'Type' } },
                { name: 'category', type: 'select', defaultValue: 'residential', options: categoryOptions, label: { ar: 'سكني أو تجاري', en: 'Category' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'price', type: 'number', min: 0, label: { ar: 'السعر (درهم)', en: 'Price (AED)' }, admin: { description: { ar: 'للإيجار: الإيجار السنوي', en: 'For rent: yearly rent' } } },
                { name: 'size', type: 'number', min: 0, label: { ar: 'المساحة (قدم²)', en: 'Size (sqft)' } },
                { name: 'bedrooms', type: 'number', min: 0, label: { ar: 'غرف النوم', en: 'Bedrooms' }, admin: { description: { ar: '0 = استوديو', en: '0 = studio' } } },
                { name: 'bathrooms', type: 'number', min: 0, label: { ar: 'الحمامات', en: 'Bathrooms' } },
                { name: 'serviceCharge', type: 'number', min: 0, label: { ar: 'رسوم الخدمة (درهم/قدم² سنوياً)', en: 'Service charge (AED/sqft/yr)' } },
              ],
            },
            {
              type: 'row',
              fields: [
                { name: 'area', type: 'relationship', relationTo: 'areas', label: { ar: 'المنطقة', en: 'Area' } },
                { name: 'project', type: 'relationship', relationTo: 'projects', filterOptions: ({ req }) => (devOf(req.user) ? { developer: { equals: devOf(req.user) } } : true), label: { ar: 'تابع لمشروع (اختياري)', en: 'Project (optional)' } },
                { name: 'developer', type: 'relationship', relationTo: 'developers', filterOptions: ({ req }) => (devOf(req.user) ? { id: { equals: devOf(req.user) } } : true), label: { ar: 'المطوّر', en: 'Developer' }, admin: { description: { ar: 'لو الوحدة تابعة لمشروع بيتملى لوحده', en: 'Filled from the project when empty' } } },
              ],
            },
            { type: 'row', fields: [permitField as any, mapsLinkField as any] },
            ...(pinFields as any),
            {
              type: 'row',
              admin: { condition: (d) => d?.purpose === 'rent' },
              fields: [
                { name: 'cheques', type: 'number', min: 1, max: 12, label: { ar: 'عدد الشيكات', en: 'Cheques' } },
                { name: 'furnished', type: 'checkbox', label: { ar: 'مفروشة', en: 'Furnished' } },
              ],
            },
            {
              type: 'collapsible',
              label: { ar: 'تفاصيل تجارية', en: 'Commercial details' },
              admin: { condition: (d) => d?.category === 'commercial' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'zone', type: 'select', label: { ar: 'فري زون أو مين لاند', en: 'Free zone / mainland' }, options: [{ label: { ar: 'فري زون', en: 'Free zone' }, value: 'freezone' }, { label: { ar: 'مين لاند', en: 'Mainland' }, value: 'mainland' }] },
                    { name: 'allowedUse', type: 'text', localized: true, label: { ar: 'النشاط المسموح', en: 'Allowed activity' }, admin: { placeholder: 'مثلاً: تخزين، مطاعم، مكاتب' } },
                  ],
                },
                {
                  type: 'row',
                  fields: [
                    { name: 'powerKw', type: 'number', min: 0, label: { ar: 'الكهربا (كيلووات)', en: 'Power (kW)' } },
                    { name: 'ceilingHeight', type: 'number', min: 0, label: { ar: 'ارتفاع السقف (متر)', en: 'Ceiling height (m)' } },
                    { name: 'loadingBays', type: 'number', min: 0, label: { ar: 'أماكن التحميل', en: 'Loading bays' } },
                  ],
                },
              ],
            },
            { name: 'summary', type: 'textarea', localized: true, maxLength: 220, label: { ar: 'وصف قصير', en: 'Short summary' } },
            { name: 'heroImage', type: 'upload', relationTo: 'media', required: true, label: { ar: 'الصورة الرئيسية', en: 'Main image' } },
          ],
        },
        {
          label: { ar: 'الصور والفيديو', en: 'Media' },
          fields: [
            {
              name: 'gallery', type: 'array', label: { ar: 'معرض الصور', en: 'Gallery' },
              labels: { singular: { ar: 'صورة', en: 'Image' }, plural: { ar: 'صور', en: 'Images' } },
              admin: { description: { ar: 'اسحب الصور لتغيير ترتيبها', en: 'Drag to reorder' } },
              fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true }],
            },
            { name: 'videoUrl', type: 'text', label: { ar: 'لينك فيديو (يوتيوب / فيميو)', en: 'Video URL' } },
          ],
        },
        {
          label: { ar: 'الوصف والمميزات', en: 'Details' },
          fields: [
            { name: 'description', type: 'richText', localized: true, label: { ar: 'الوصف التفصيلي', en: 'Description' } },
            {
              name: 'features', type: 'array', label: { ar: 'المميزات', en: 'Features' },
              labels: { singular: { ar: 'ميزة', en: 'Feature' }, plural: { ar: 'مميزات', en: 'Features' } },
              fields: [{ name: 'name', type: 'text', localized: true, required: true, label: { ar: 'الميزة', en: 'Feature' }, admin: { placeholder: 'مثلاً: بلكونة كبيرة' } }],
            },
          ],
        },
        {
          label: { ar: 'الموقع', en: 'Location' },
          fields: [
            { name: 'address', type: 'text', localized: true, label: { ar: 'العنوان', en: 'Address' } },
          ],
        },
        { label: 'SEO', fields: [seoFields] },
      ],
    },
    slugField('title'),
    { name: 'availability', type: 'select', defaultValue: 'available', options: availabilityOptions, label: { ar: 'حالة التوفر', en: 'Availability' }, admin: { position: 'sidebar' } },
    { name: 'refNo', type: 'text', label: { ar: 'رقم مرجعي (اختياري)', en: 'Reference no.' }, admin: { position: 'sidebar' } },
    { name: 'devDelete', type: 'ui', admin: { position: 'sidebar', components: { Field: '/components/admin/DevDeleteRequest#DevDeleteRequest' } } },
    { name: 'featured', type: 'checkbox', label: { ar: 'وحدة مميزة', en: 'Featured' }, admin: { position: 'sidebar' } },
  ],
}
