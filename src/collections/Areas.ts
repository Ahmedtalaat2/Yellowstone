import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, hiddenUnless } from '../access'
import { seoFieldsEn, slugField } from '../lib/slug'
import { mapsLinkField, pinFields } from './Projects'
import { coordsFromLink } from '../lib/geo'
import { englishSync } from '../lib/enSync'
import { arCard, enCard, enText } from '../lib/langCards'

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

const en = englishSync('areas', { name: 'nameEn', shortDescription: 'shortDescriptionEn', description: 'descriptionEn', 'seo.metaTitle': 'seo.metaTitleEn', 'seo.metaDescription': 'seo.metaDescriptionEn' }, [
  { name: 'features', fields: { name: 'nameEn' } },
  { name: 'services', fields: { name: 'nameEn' } },
], 'name')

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
      en.beforeChange,
    ],
    afterChange: [...refreshSite.afterChange, en.afterChange],
  },
  labels: { singular: { ar: 'منطقة', en: 'Area' }, plural: { ar: 'المناطق', en: 'Areas' } },
  admin: { hidden: hiddenUnless('catalog'), components: { beforeList: ['/components/admin/EstateTabs#EstateTabs'] }, useAsTitle: 'name', group: { ar: 'المحتوى', en: 'Content' }, defaultColumns: ['name', 'emirate', 'updatedAt'] },
  access: { create: canSection('catalog'), update: canSection('catalog'), delete: adminOnly, read: () => true },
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
                { name: 'dldName', type: 'text', label: { ar: 'الاسم الرسمي في دائرة الأراضي', en: 'Official DLD area name' } },
              ],
            },
            { ...(mapsLinkField as any), label: { ar: 'لينك المنطقة على الخريطة', en: 'Google Maps link' }, admin: { className: 'ys-wide' } },
            ...(pinFields as any),
            { name: 'featured', type: 'checkbox', label: { ar: 'تظهر في الرئيسية', en: 'Show on home' } },
            { name: 'image', type: 'upload', relationTo: 'media', label: { ar: 'صورة الغلاف', en: 'Cover image' } },
          ],
        },
        {
          label: { ar: 'الاسم والوصف', en: 'Name & description' },
          fields: [
            arCard([
              { name: 'name', type: 'text', required: true, localized: true, label: { ar: 'اسم المنطقة', en: 'Name (Arabic)' } },
              { name: 'shortDescription', type: 'textarea', localized: true, maxLength: 300, label: { ar: 'وصف مختصر', en: 'Short description (Arabic)' } },
              { name: 'description', type: 'richText', localized: true, label: { ar: 'دليل المنطقة', en: 'Area guide (Arabic)' } },
            ]),
            enCard([
              { name: 'nameEn', type: 'text', label: 'Name' },
              { name: 'shortDescriptionEn', type: 'textarea', maxLength: 300, label: 'Short description' },
              { name: 'descriptionEn', type: 'richText', label: 'Area guide' },
            ]),
          ],
        },
        {
          label: { ar: 'المميزات والخدمات', en: 'Highlights & services' },
          fields: [
            {
              name: 'features', type: 'array', label: { ar: 'المميزات', en: 'Highlights' },
              labels: { singular: { ar: 'ميزة', en: 'Highlight' }, plural: { ar: 'مميزات', en: 'Highlights' } },
              admin: { className: 'ys-pairs' },
              fields: [{ type: 'row', fields: [
                { name: 'name', type: 'text', localized: true, required: true, label: { ar: 'بالعربي', en: 'Arabic' }, admin: { placeholder: 'مثلاً: مدارس دولية قريبة' } },
                enText('nameEn', 'e.g. International schools nearby'),
              ] }],
            },
            {
              name: 'services', type: 'array', label: { ar: 'الخدمات القريبة', en: 'Nearby services' },
              labels: { singular: { ar: 'خدمة', en: 'Service' }, plural: { ar: 'خدمات', en: 'Services' } },
              admin: { className: 'ys-pairs' },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'kind', type: 'select', required: true, label: { ar: 'النوع', en: 'Type' }, options: serviceKindOptions },
                    { name: 'minutes', type: 'number', min: 0, label: { ar: 'دقايق بالعربية', en: 'Minutes by car' } },
                    { name: 'name', type: 'text', localized: true, required: true, label: { ar: 'الاسم بالعربي', en: 'Name (Arabic)' } },
                    enText('nameEn'),
                  ],
                },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [{ ...slugField('name'), admin: {} } as any, seoFieldsEn] },
      ],
    },
  ],
}
