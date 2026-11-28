import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, hiddenUnless } from '../access'
import { seoFields, slugField } from '../lib/slug'

export const Developers: CollectionConfig = {
  slug: 'developers',
  hooks: refreshSite,
  labels: { singular: { ar: 'مطوّر', en: 'Developer' }, plural: { ar: 'المطوّرين', en: 'Developers' } },
  admin: { hidden: hiddenUnless('catalog'), useAsTitle: 'name', group: { ar: 'المحتوى', en: 'Content' } },
  access: { create: canSection('catalog'), update: canSection('catalog'), delete: adminOnly, read: () => true },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: { ar: 'اسم المطوّر', en: 'Name' } },
    { name: 'logo', type: 'upload', relationTo: 'media', label: { ar: 'اللوجو', en: 'Logo' } },
    { name: 'description', type: 'richText', localized: true, label: { ar: 'نبذة', en: 'About' } },
    { name: 'website', type: 'text', label: { ar: 'الموقع الرسمي', en: 'Website' } },
    seoFields,
    slugField('name'),
  ],
}
