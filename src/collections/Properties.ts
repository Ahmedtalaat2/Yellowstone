import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, devOf, hiddenUnlessDev, listingRead, listingWrite } from '../access'
import { seoFieldsEn, slugField } from '../lib/slug'
import { categoryOptions, mapsLinkField, permitField, pinFields, propertyTypeOptions } from './Projects'
import { copyName, listingAfterChange, listingBeforeChange } from '../lib/listingRules'
import { devListingAfterChange } from '../lib/devRequests'
import { englishSync } from '../lib/enSync'
import { seoAuto, seoAutoField } from '../lib/seoAuto'
import { arCard, enCard, enText, kit, more, priceHint, quick } from '../lib/langCards'
import { commercialTypes } from '../lib/formPresets'

const hasRooms = (d: any) => d?.type !== 'land' && !commercialTypes.includes(d?.type)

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
  hooks: { ...refreshSite, beforeChange: [listingBeforeChange('property'), seoAuto('property'), en.beforeChange], afterChange: [...refreshSite.afterChange, listingAfterChange('property'), devListingAfterChange('property'), en.afterChange] },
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
    kit('UnitAuto'),
    {
      type: 'tabs',
      tabs: [
        {
          label: { ar: 'البيانات', en: 'Details' },
          fields: [
            quick({ name: 'purpose', type: 'select', required: true, defaultValue: 'sale', options: purposeOptions, label: { ar: 'بيع أو إيجار', en: 'Purpose' } }, 'PickField'),
            quick({ name: 'completion', type: 'select', required: true, defaultValue: 'ready', options: completionOptions, label: { ar: 'جاهز أو على الخارطة', en: 'Completion' } }, 'PickField'),
            quick({ name: 'type', type: 'select', required: true, defaultValue: 'apartment', options: propertyTypeOptions, label: { ar: 'نوع الوحدة', en: 'Type' } }, 'PickField'),
            { name: 'size', type: 'number', min: 0, label: { ar: 'المساحة (قدم²)', en: 'Size (sqft)' } },
            quick({ name: 'bedrooms', type: 'number', min: 0, label: { ar: 'غرف النوم', en: 'Bedrooms' }, admin: { condition: (d: any) => hasRooms(d) && d?.type !== 'studio' } }, 'CountField', { studio: true }),
            quick({ name: 'bathrooms', type: 'number', min: 0, label: { ar: 'الحمامات', en: 'Bathrooms' }, admin: { condition: (d: any) => d?.type !== 'land' } }, 'CountField'),
            {
              type: 'row',
              fields: [
                { name: 'price', type: 'number', min: 0, label: { ar: 'السعر (درهم)', en: 'Price (AED)' }, admin: priceHint },
                permitField as any,
                { name: 'project', type: 'relationship', relationTo: 'projects', filterOptions: ({ req }) => (devOf(req.user) ? { developer: { equals: devOf(req.user) } } : true), label: { ar: 'المشروع (لو فيه)', en: 'Project (if any)' } },
                { name: 'area', type: 'relationship', relationTo: 'areas', label: { ar: 'المنطقة', en: 'Area' } },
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
            { ...(mapsLinkField as any), admin: { className: 'ys-wide' } },
            ...(pinFields as any),
            {
              type: 'row',
              fields: [
                { name: 'title', type: 'text', required: true, localized: true, label: { ar: 'اسم الوحدة', en: 'Title (Arabic)' }, hooks: { beforeDuplicate: [copyName('نسخة')] } },
                { name: 'titleEn', type: 'text', label: 'Title (English)', admin: { className: 'ys-ltr' }, hooks: { beforeDuplicate: [copyName('copy')] } },
              ],
            },
            { name: 'devDelete', type: 'ui', admin: { components: { Field: '/components/admin/DevDeleteRequest#DevDeleteRequest' } } },
          ],
        },
        {
          label: { ar: 'الصور والمميزات', en: 'Photos & features' },
          fields: [
            { name: 'heroImage', type: 'upload', relationTo: 'media', required: true, label: { ar: 'الصورة الرئيسية', en: 'Main image' }, admin: { hidden: true } },
            quick({
              name: 'gallery', type: 'array', label: { ar: 'معرض الصور', en: 'Gallery' },
              labels: { singular: { ar: 'صورة', en: 'Image' }, plural: { ar: 'صور', en: 'Images' } },
              fields: [{ name: 'image', type: 'upload', relationTo: 'media', required: true, label: { ar: 'الصورة', en: 'Image' } }],
            }, 'PhotoBoard'),
            quick({
              name: 'features', type: 'array', label: { ar: 'المميزات', en: 'Features' },
              labels: { singular: { ar: 'ميزة', en: 'Feature' }, plural: { ar: 'مميزات', en: 'Features' } },
              fields: [{ name: 'name', type: 'text', localized: true, required: true, label: { ar: 'بالعربي', en: 'Arabic' } }, enText('nameEn')],
            }, 'TagList', { preset: 'unitFeatures' }),
            { name: 'furnished', type: 'checkbox', label: { ar: 'مفروشة', en: 'Furnished' } },
          ],
        },
        {
          label: { ar: 'الوصف', en: 'Description' },
          fields: [
            arCard([
              { name: 'summary', type: 'textarea', localized: true, maxLength: 220, label: { ar: 'وصف قصير', en: 'Short summary (Arabic)' } },
              { name: 'description', type: 'richText', localized: true, label: { ar: 'الوصف التفصيلي', en: 'Description (Arabic)' } },
            ]),
            enCard([
              { name: 'summaryEn', type: 'textarea', maxLength: 220, label: 'Short summary' },
              { name: 'descriptionEn', type: 'richText', label: 'Description' },
            ]),
          ],
        },
        {
          label: { ar: 'تفاصيل أكتر', en: 'More details' },
          fields: [
            more({ ar: 'السعر والتوفر', en: 'Price & availability' }, [
              { type: 'row', fields: [
                { name: 'availability', type: 'select', defaultValue: 'available', options: availabilityOptions, label: { ar: 'حالة التوفر', en: 'Availability' } },
                { name: 'serviceCharge', type: 'number', min: 0, label: { ar: 'رسوم الخدمة (درهم/قدم² سنوياً)', en: 'Service charge (AED/sqft/yr)' } },
                { name: 'developer', type: 'relationship', relationTo: 'developers', filterOptions: ({ req }) => (devOf(req.user) ? { id: { equals: devOf(req.user) } } : true), label: { ar: 'المطوّر', en: 'Developer' } },
                { name: 'refNo', type: 'text', label: { ar: 'رقم مرجعي', en: 'Reference no.' } },
                { name: 'category', type: 'select', defaultValue: 'residential', options: categoryOptions, label: { ar: 'سكني أو تجاري', en: 'Category' } },
                { name: 'featured', type: 'checkbox', label: { ar: 'وحدة مميزة', en: 'Featured' } },
              ] },
            ]),
            more({ ar: 'يظهر في صفحة الوحدة', en: 'Shown on the unit page' }, [
              { name: 'showMonthly', type: 'checkbox', defaultValue: false, admin: { condition: (d) => d?.purpose !== 'rent' }, label: { ar: 'القسط الشهري', en: 'Monthly payment' } },
              { name: 'showPsf', type: 'checkbox', defaultValue: false, label: { ar: 'سعر القدم', en: 'Price per sqft' } },
              { name: 'showAreaCompare', type: 'checkbox', defaultValue: false, label: { ar: 'المقارنة بمتوسط المنطقة', en: 'Area average comparison' } },
            ], { className: 'ys-ticks' }),
            more({ ar: 'تفاصيل تجارية', en: 'Commercial details' }, [
              { type: 'row', fields: [
                { name: 'zone', type: 'select', label: { ar: 'فري زون أو مين لاند', en: 'Free zone / mainland' }, options: [{ label: { ar: 'فري زون', en: 'Free zone' }, value: 'freezone' }, { label: { ar: 'مين لاند', en: 'Mainland' }, value: 'mainland' }] },
                { name: 'allowedUse', type: 'text', localized: true, label: { ar: 'النشاط المسموح بالعربي', en: 'Allowed activity (Arabic)' }, admin: { placeholder: 'مثلاً: تخزين، مطاعم، مكاتب' } },
                { name: 'allowedUseEn', type: 'text', label: { ar: 'النشاط المسموح بالإنجليزي', en: 'Allowed activity (English)' }, admin: { className: 'ys-ltr', placeholder: 'e.g. Storage, restaurants, offices' } },
                { name: 'powerKw', type: 'number', min: 0, label: { ar: 'الكهربا (كيلووات)', en: 'Power (kW)' } },
                { name: 'ceilingHeight', type: 'number', min: 0, label: { ar: 'ارتفاع السقف (متر)', en: 'Ceiling height (m)' } },
                { name: 'loadingBays', type: 'number', min: 0, label: { ar: 'أماكن التحميل', en: 'Loading bays' } },
              ] },
            ], { condition: (d: any) => d?.category === 'commercial' }),
            more({ ar: 'المرافق والأماكن القريبة', en: 'Amenities & nearby' }, [
              quick({
              name: 'amenities', type: 'array', label: { ar: 'المرافق', en: 'Amenities' },
              labels: { singular: { ar: 'مرفق', en: 'Amenity' }, plural: { ar: 'مرافق', en: 'Amenities' } },
              fields: [{ name: 'name', type: 'text', localized: true, required: true, label: { ar: 'بالعربي', en: 'Arabic' } }, enText('nameEn')],
            }, 'TagList', { preset: 'amenities' }),
              { type: 'row', fields: [
                { name: 'address', type: 'text', localized: true, label: { ar: 'العنوان بالعربي', en: 'Address (Arabic)' } },
                { name: 'addressEn', type: 'text', label: { ar: 'العنوان بالإنجليزي', en: 'Address (English)' }, admin: { className: 'ys-ltr' } },
              ] },
              kit('NearbyQuick'),
              {
                name: 'nearby', type: 'array', admin: { className: 'ys-pairs ys-three' }, label: { ar: 'أماكن قريبة', en: 'Nearby' },
                labels: { singular: { ar: 'مكان', en: 'Place' }, plural: { ar: 'أماكن', en: 'Places' } },
                fields: [{ type: 'row', fields: [
                  { name: 'place', type: 'text', localized: true, required: true, label: { ar: 'بالعربي', en: 'Arabic' } },
                  enText('placeEn'),
                  { name: 'minutes', type: 'number', min: 0, label: { ar: 'دقايق بالعربية', en: 'Minutes by car' } },
                ] }],
              },
            ]),
            more({ ar: 'المخطط والفيديو', en: 'Floor plan & video' }, [
              { name: 'floorPlan', type: 'upload', relationTo: 'media', label: { ar: 'مخطط الوحدة', en: 'Floor plan' } },
              { name: 'videoUrl', type: 'text', label: { ar: 'لينك فيديو (يوتيوب / فيميو)', en: 'Video URL' }, admin: { className: 'ys-wide' } },
            ]),
            more('SEO', [{ ...slugField('title'), admin: {} } as any, seoFieldsEn, seoAutoField]),
          ],
        },
      ],
    },
  ],
}
