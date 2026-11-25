import type { CollectionConfig } from 'payload'
import { seoFields, slugField } from '../lib/slug'

export const Developers: CollectionConfig = {
  slug: 'developers',
  labels: { singular: { ar: 'مطوّر', en: 'Developer' }, plural: { ar: 'المطوّرين', en: 'Developers' } },
  admin: { useAsTitle: 'name', group: { ar: 'المحتوى', en: 'Content' } },
  access: { read: () => true },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: { ar: 'اسم المطوّر', en: 'Name' } },
    { name: 'logo', type: 'upload', relationTo: 'media', label: { ar: 'اللوجو', en: 'Logo' } },
    { name: 'description', type: 'richText', localized: true, label: { ar: 'نبذة', en: 'About' } },
    { name: 'website', type: 'text', label: { ar: 'الموقع الرسمي', en: 'Website' } },
    seoFields,
    slugField('name'),
  ],
}
