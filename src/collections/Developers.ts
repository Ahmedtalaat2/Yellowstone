import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, devOf, hiddenUnlessDev, isDev } from '../access'
import { developerBeforeChange } from '../lib/devRequests'
import type { Where } from 'payload'
import { seoFields, slugField } from '../lib/slug'

export const Developers: CollectionConfig = {
  slug: 'developers',
  hooks: { ...refreshSite, beforeChange: [developerBeforeChange] },
  labels: { singular: { ar: 'مطوّر', en: 'Developer' }, plural: { ar: 'المطوّرين', en: 'Developers' } },
  admin: { hidden: hiddenUnlessDev('catalog'), components: { beforeList: ['/components/admin/EstateTabs#EstateTabs'] }, useAsTitle: 'name', defaultColumns: ['name', 'updatedAt'], group: { ar: 'المحتوى', en: 'Content' } },
  access: {
    create: canSection('catalog'),
    // a developer account edits only its own profile (as a request, see developerBeforeChange)
    update: ({ req }) => (isDev(req.user) ? (devOf(req.user) ? ({ id: { equals: devOf(req.user) } } as Where) : false) : canSection('catalog')({ req } as never)),
    delete: adminOnly,
    read: () => true,
  },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: { ar: 'اسم المطوّر', en: 'Name' } },
    { name: 'logo', type: 'upload', relationTo: 'media', label: { ar: 'اللوجو', en: 'Logo' } },
    { name: 'cover', type: 'upload', relationTo: 'media', label: { ar: 'صورة الغلاف', en: 'Cover image' } },
    { name: 'shortDescription', type: 'textarea', localized: true, maxLength: 300, label: { ar: 'وصف مختصر', en: 'Short description' } },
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
