import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, devOf, hiddenUnlessDev, listingRead, listingWrite } from '../access'
import { seoFieldsEn, slugField } from '../lib/slug'
import { categoryOptions, mapsLinkField, permitField, pinFields, propertyTypeOptions } from './Projects'
import { listingAfterChange, listingBeforeChange } from '../lib/listingRules'
import { devListingAfterChange } from '../lib/devRequests'
import { englishSync } from '../lib/enSync'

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

const en = englishSync('properties', { title: 'titleEn', summary: 'summaryEn', description: 'descriptionEn', address: 'addressEn', allowedUse: 'allowedUseEn', 'seo.metaTitle': 'seo.metaTitleEn', 'seo.metaDescription': 'seo.metaDescriptionEn' }, [
  { name: 'features', fields: { name: 'nameEn' } },
  { name: 'amenities', fields: { name: 'nameEn' } },
  { name: 'nearby', fields: { place: 'placeEn' } },
])

/** Single units (an apartment, a villa...) — separate from whole projects, optionally linked to one. */
export const Properties: CollectionConfig = {
  slug: 'properties',
  hooks: { ...refreshSite, beforeChange: [listingBeforeChange('property'), en.beforeChange], afterChange: [...refreshSite.afterChange, listingAfterChange('property'), devListingAfterChange('property'), en.afterChange] },
  labels: { singular: { ar: 'وحدة', en: 'Unit' }, plural: { ar: 'الوحدات', en: 'Units' } },
  admin: {
    hidden: hiddenUnlessDev('projects'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'purpose', 'type', 'area', 'price', 'availability', '_status'],
    group: { ar: 'المحتوى', en: 'Content' },
    components: { views: { list: { Component: '/components/admin/UnitsList#UnitsList' } } },
    listSearchableFields: ['title', 'refNo'],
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
                { name: 'area', type: 'relationship', relationTo: 'areas', label: { ar: 'المنطقة', en: 'Area' } },
                { name: 'project', type: 'relationship', relationTo: 'projects', filterOptions: ({ req }) => (devOf(req.user) ? { developer: { equals: devOf(req.user) } } : true), label: { ar: 'تابع لمشروع (اختياري)', en: 'Project (optional)' } },
                { name: 'developer', type: 'relationship', relationTo: 'developers', filterOptions: ({ req }) => (devOf(req.user) ? { id: { equals: devOf(req.user) } } : true), label: { ar: 'المطوّر', en: 'Developer' } },
                { name: 'availability', type: 'select', defaultValue: 'available', options: availabilityOptions, label: { ar: 'حالة التوفر', en: 'Availability' } },
              ],
            },
            { type: 'row', fields: [permitField as any, { name: 'refNo', type: 'text', label: { ar: 'رقم مرجعي (اختياري)', en: 'Reference no.' } }] },
            { name: 'featured', type: 'checkbox', label: { ar: 'وحدة مميزة', en: 'Featured' } },
            { name: 'devDelete', type: 'ui', admin: { components: { Field: '/components/admin/DevDeleteRequest#DevDeleteRequest' } } },
          ],
        },
        {
          label: { ar: 'المواصفات والسعر', en: 'Specs & price' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'price', type: 'number', min: 0, label: { ar: 'السعر (درهم)', en: 'Price (AED)' } },
                { name: 'size', type: 'number', min: 0, label: { ar: 'المساحة (قدم²)', en: 'Size (sqft)' } },
                { name: 'bedrooms', type: 'number', min: 0, label: { ar: 'غرف النوم', en: 'Bedrooms' } },
                { name: 'bathrooms', type: 'number', min: 0, label: { ar: 'الحمامات', en: 'Bathrooms' } },
                { name: 'serviceCharge', type: 'number', min: 0, label: { ar: 'رسوم الخدمة (درهم/قدم² سنوياً)', en: 'Service charge (AED/sqft/yr)' } },
              ],
            },
            {
              type: 'row',
              admin: { condition: (d) => d?.purpose === 'rent' },
              fields: [
                { name: 'cheques', type: 'number', min: 1, max: 12, label: { ar: 'عدد الشيكات', en: 'Cheques' } },
                { name: 'availableFrom', type: 'date', label: { ar: 'متاحة من', en: 'Available from' }, admin: { date: { pickerAppearance: 'dayOnly', displayFormat: 'd/M/yyyy' } } },
              ],
            },
            {
              type: 'collapsible',
              label: { ar: 'يظهر في صفحة الوحدة', en: 'Shown on the unit page' },
              admin: { className: 'ys-ticks' },
              fields: [
                { name: 'furnished', type: 'checkbox', label: { ar: 'مفروشة', en: 'Furnished' } },
                { name: 'showMonthly', type: 'checkbox', defaultValue: false, admin: { condition: (d) => d?.purpose !== 'rent' }, label: { ar: 'القسط الشهري', en: 'Monthly payment' } },
                { name: 'showPsf', type: 'checkbox', defaultValue: false, label: { ar: 'سعر القدم', en: 'Price per sqft' } },
                { name: 'showAreaCompare', type: 'checkbox', defaultValue: false, label: { ar: 'المقارنة بمتوسط المنطقة', en: 'Area average comparison' } },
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
                    { name: 'allowedUse', type: 'text', localized: true, label: { ar: 'النشاط المسموح بالعربي', en: 'Allowed activity (Arabic)' }, admin: { placeholder: 'مثلاً: تخزين، مطاعم، مكاتب' } },
                    { name: 'allowedUseEn', type: 'text', label: { ar: 'النشاط المسموح بالإنجليزي', en: 'Allowed activity (English)' }, admin: { className: 'ys-ltr', placeholder: 'e.g. Storage, restaurants, offices' } },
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
          ],
        },
        {
          label: { ar: 'العنوان والوصف', en: 'Title & description' },
          fields: [
            {
              type: 'collapsible',
              label: 'عربي',
              admin: { className: 'ys-lang-card' },
              fields: [
                { name: 'title', type: 'text', required: true, localized: true, label: { ar: 'اسم الوحدة', en: 'Title (Arabic)' }, admin: { placeholder: 'مثلاً: شقة غرفتين بإطلالة على المارينا' } },
                { name: 'summary', type: 'textarea', localized: true, maxLength: 220, label: { ar: 'وصف قصير', en: 'Short summary (Arabic)' } },
                { name: 'description', type: 'richText', localized: true, label: { ar: 'الوصف التفصيلي', en: 'Description (Arabic)' } },
              ],
            },
            {
              type: 'collapsible',
              label: 'English',
              admin: { className: 'ys-lang-card ys-en' },
              fields: [
                { name: 'titleEn', type: 'text', label: 'Title', admin: { placeholder: 'e.g. 2-bed apartment with Marina view' } },
                { name: 'summaryEn', type: 'textarea', maxLength: 220, label: 'Short summary' },
                { name: 'descriptionEn', type: 'richText', label: 'Description' },
              ],
            },
          ],
        },
        {
          label: { ar: 'الصور والفيديو', en: 'Media' },
          fields: [
            { name: 'heroImage', type: 'upload', relationTo: 'media', required: true, label: { ar: 'الصورة الرئيسية', en: 'Main image' } },
            {
              name: 'gallery', type: 'array', label: { ar: 'معرض الصور', en: 'Gallery' },
              labels: { singular: { ar: 'صورة', en: 'Image' }, plural: { ar: 'صور', en: 'Images' } },
              fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true, label: { ar: 'الصورة', en: 'Image' } }],
            },
            { name: 'floorPlan', type: 'upload', relationTo: 'media', label: { ar: 'مخطط الوحدة', en: 'Floor plan' } },
            { name: 'videoUrl', type: 'text', label: { ar: 'لينك فيديو (يوتيوب / فيميو)', en: 'Video URL' }, admin: { className: 'ys-wide' } },
          ],
        },
        {
          label: { ar: 'المميزات والمكان', en: 'Features & location' },
          fields: [
            {
              name: 'features', type: 'array', admin: { className: 'ys-pairs' }, label: { ar: 'المميزات', en: 'Features' },
              labels: { singular: { ar: 'ميزة', en: 'Feature' }, plural: { ar: 'مميزات', en: 'Features' } },
              fields: [{ type: 'row', fields: [
                { name: 'name', type: 'text', localized: true, required: true, label: { ar: 'بالعربي', en: 'Arabic' }, admin: { placeholder: 'مثلاً: بلكونة كبيرة' } },
                { name: 'nameEn', type: 'text', label: 'English', admin: { className: 'ys-ltr', placeholder: 'e.g. Large balcony' } },
              ] }],
            },
            {
              name: 'amenities', type: 'array', admin: { className: 'ys-pairs' }, label: { ar: 'المرافق', en: 'Amenities' },
              labels: { singular: { ar: 'مرفق', en: 'Amenity' }, plural: { ar: 'مرافق', en: 'Amenities' } },
              fields: [{ type: 'row', fields: [
                { name: 'name', type: 'text', localized: true, required: true, label: { ar: 'بالعربي', en: 'Arabic' }, admin: { placeholder: 'مثلاً: حمام سباحة' } },
                { name: 'nameEn', type: 'text', label: 'English', admin: { className: 'ys-ltr', placeholder: 'e.g. Swimming pool' } },
              ] }],
            },
            { ...(mapsLinkField as any), admin: { className: 'ys-wide' } },
            ...(pinFields as any),
            { type: 'row', fields: [
              { name: 'address', type: 'text', localized: true, label: { ar: 'العنوان بالعربي', en: 'Address (Arabic)' } },
              { name: 'addressEn', type: 'text', label: { ar: 'العنوان بالإنجليزي', en: 'Address (English)' }, admin: { className: 'ys-ltr' } },
            ] },
            {
              name: 'nearby', type: 'array', admin: { className: 'ys-pairs ys-three' }, label: { ar: 'أماكن قريبة', en: 'Nearby' },
              labels: { singular: { ar: 'مكان', en: 'Place' }, plural: { ar: 'أماكن', en: 'Places' } },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'place', type: 'text', localized: true, required: true, label: { ar: 'بالعربي', en: 'Arabic' } },
                    { name: 'placeEn', type: 'text', label: 'English', admin: { className: 'ys-ltr' } },
                    { name: 'minutes', type: 'number', min: 0, label: { ar: 'دقايق بالعربية', en: 'Minutes by car' } },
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
