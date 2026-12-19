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
    { name: 'shortDescription', type: 'textarea', localized: true, maxLength: 300, label: { ar: 'وصف مختصر', en: 'Short description' }, admin: { description: { ar: 'سطرين بيظهروا في كارت المطور وفي الشات', en: 'Shown on the card and used by the chat' } } },
    {
      type: 'row',
      fields: [
        { name: 'foundedYear', type: 'number', min: 1900, max: 2100, label: { ar: 'سنة التأسيس', en: 'Founded' } },
        { name: 'headquarters', type: 'text', localized: true, label: { ar: 'المقر', en: 'Headquarters' }, admin: { placeholder: 'دبي، الإمارات' } },
        { name: 'dldNumber', type: 'text', label: { ar: 'رقم التسجيل في دائرة الأراضي', en: 'DLD registration no.' } },
      ],
    },
    { name: 'description', type: 'richText', localized: true, label: { ar: 'نبذة مفصلة', en: 'About' } },
    // Ahmed: no links that take the client away from the site, so the website is kept but never shown.
    { name: 'website', type: 'text', admin: { hidden: true } },
    seoFields,
    slugField('name'),
  ],
}
