import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, hiddenUnless } from '../access'
import { seoFields, slugField } from '../lib/slug'

export const Areas: CollectionConfig = {
  slug: 'areas',
  hooks: refreshSite,
  labels: { singular: { ar: 'منطقة', en: 'Area' }, plural: { ar: 'المناطق', en: 'Areas' } },
  admin: { hidden: hiddenUnless('catalog'), useAsTitle: 'name', group: { ar: 'المحتوى', en: 'Content' }, defaultColumns: ['name', 'emirate', 'updatedAt'] },
  access: { create: canSection('catalog'), update: canSection('catalog'), delete: adminOnly, read: () => true },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: { ar: 'اسم المنطقة', en: 'Name' } },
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
    { name: 'description', type: 'richText', localized: true, label: { ar: 'دليل المنطقة', en: 'Area guide' } },
    {
      name: 'features', type: 'array', label: { ar: 'المميزات والخدمات', en: 'Highlights' },
      labels: { singular: { ar: 'ميزة', en: 'Highlight' }, plural: { ar: 'مميزات', en: 'Highlights' } },
      fields: [{ name: 'name', type: 'text', localized: true, required: true, label: { ar: 'الميزة', en: 'Highlight' }, admin: { placeholder: 'مثلاً: مدارس دولية قريبة' } }],
    },
    seoFields,
    slugField('name'),
    { name: 'featured', type: 'checkbox', label: { ar: 'تظهر في الرئيسية', en: 'Show on home' }, admin: { position: 'sidebar' } },
  ],
}
