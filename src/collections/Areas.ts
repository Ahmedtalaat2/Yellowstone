import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, hiddenUnless } from '../access'
import { seoFields, slugField } from '../lib/slug'
import { mapsLinkField, pinFields } from './Projects'
import { coordsFromLink } from '../lib/geo'

export const serviceKindOptions = [
  { label: { ar: 'مدرسة', en: 'School' }, value: 'school' },
  { label: { ar: 'جامعة', en: 'University' }, value: 'university' },
  { label: { ar: 'مسجد', en: 'Mosque' }, value: 'mosque' },
  { label: { ar: 'مستشفى / عيادة', en: 'Hospital / clinic' }, value: 'hospital' },
  { label: { ar: 'حديقة / منطقة خضراء', en: 'Park' }, value: 'park' },
  { label: { ar: 'مول / سوبرماركت', en: 'Mall / supermarket' }, value: 'mall' },
  { label: { ar: 'مترو / مواصلات', en: 'Metro / transport' }, value: 'metro' },
  { label: { ar: 'شاطئ', en: 'Beach' }, value: 'beach' },
]

export const Areas: CollectionConfig = {
  slug: 'areas',
  hooks: {
    ...refreshSite,
    beforeChange: [
      async ({ data, originalDoc }) => {
        if (data && 'mapsLink' in data && data.mapsLink !== originalDoc?.mapsLink) {
          const c = await coordsFromLink(data.mapsLink)
          data.lat = c?.lat ?? null
          data.lng = c?.lng ?? null
        }
        return data
      },
    ],
  },
  labels: { singular: { ar: 'منطقة', en: 'Area' }, plural: { ar: 'المناطق', en: 'Areas' } },
  admin: { hidden: hiddenUnless('catalog'), useAsTitle: 'name', group: { ar: 'المحتوى', en: 'Content' }, defaultColumns: ['name', 'emirate', 'updatedAt'] },
  access: { create: canSection('catalog'), update: canSection('catalog'), delete: adminOnly, read: () => true },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: { ar: 'اسم المنطقة', en: 'Name' } },
    { name: 'dldName', type: 'text', label: { ar: 'الاسم الرسمي في دائرة الأراضي', en: 'Official DLD area name' }, admin: { description: { ar: 'بالإنجليزي زي ما مكتوب في بيانات دبي المفتوحة (مثلاً: Al Barsha South Fourth)، علشان أرقام السوق تتربط بالمنطقة.', en: 'As written in Dubai open data, so market figures link to this area.' } } },
    {
      name: 'emirate',
      type: 'select',
      defaultValue: 'dubai',
      label: { ar: 'الإمارة', en: 'Emirate' },
      options: [
        { label: { ar: 'دبي', en: 'Dubai' }, value: 'dubai' },
        { label: { ar: 'أبوظبي', en: 'Abu Dhabi' }, value: 'abu-dhabi' },
        { label: { ar: 'الشارقة', en: 'Sharjah' }, value: 'sharjah' },
        { label: { ar: 'رأس الخيمة', en: 'Ras Al Khaimah' }, value: 'rak' },
        { label: { ar: 'عجمان', en: 'Ajman' }, value: 'ajman' },
      ],
    },
    { name: 'image', type: 'upload', relationTo: 'media', label: { ar: 'صورة', en: 'Image' } },
    { name: 'shortDescription', type: 'textarea', localized: true, maxLength: 300, label: { ar: 'وصف مختصر', en: 'Short description' } },
    { ...(mapsLinkField as any), label: { ar: 'لينك المنطقة على الخريطة', en: 'Google Maps link' } },
    ...(pinFields as any),
    { name: 'description', type: 'richText', localized: true, label: { ar: 'دليل المنطقة', en: 'Area guide' } },
    {
      name: 'features', type: 'array', label: { ar: 'المميزات والخدمات', en: 'Highlights' },
      labels: { singular: { ar: 'ميزة', en: 'Highlight' }, plural: { ar: 'مميزات', en: 'Highlights' } },
      fields: [{ name: 'name', type: 'text', localized: true, required: true, label: { ar: 'الميزة', en: 'Highlight' }, admin: { placeholder: 'مثلاً: مدارس دولية قريبة' } }],
    },
    {
      name: 'services', type: 'array', label: { ar: 'الخدمات القريبة', en: 'Nearby services' },
      labels: { singular: { ar: 'خدمة', en: 'Service' }, plural: { ar: 'خدمات', en: 'Services' } },
      admin: { description: { ar: 'مدارس ومساجد ومستشفيات ومناطق خضراء... بتظهر في صفحة المنطقة والشات بيجاوب منها', en: 'Schools, mosques, hospitals, parks...' } },
      fields: [
        {
          type: 'row',
          fields: [
            { name: 'kind', type: 'select', required: true, label: { ar: 'النوع', en: 'Type' }, options: serviceKindOptions },
            { name: 'name', type: 'text', localized: true, required: true, label: { ar: 'الاسم', en: 'Name' } },
            { name: 'minutes', type: 'number', min: 0, label: { ar: 'دقايق بالعربية', en: 'Minutes by car' } },
          ],
        },
      ],
    },
    seoFields,
    slugField('name'),
    { name: 'featured', type: 'checkbox', label: { ar: 'تظهر في الرئيسية', en: 'Show on home' }, admin: { position: 'sidebar' } },
  ],
}
