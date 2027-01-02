import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, devOf, hiddenUnlessDev, isDev } from '../access'
import { developerBeforeChange } from '../lib/devRequests'
import type { Where } from 'payload'
import { seoFieldsEn, slugField } from '../lib/slug'
import { englishSync } from '../lib/enSync'
import { seoAuto, seoAutoField } from '../lib/seoAuto'
import { arCard, enCard, more } from '../lib/langCards'

const en = englishSync('developers', { name: 'nameEn', headquarters: 'headquartersEn', shortDescription: 'shortDescriptionEn', description: 'descriptionEn', 'seo.metaTitle': 'seo.metaTitleEn', 'seo.metaDescription': 'seo.metaDescriptionEn' }, [], 'name')

export const Developers: CollectionConfig = {
  slug: 'developers',
  hooks: { ...refreshSite, beforeChange: [developerBeforeChange, seoAuto('developer'), en.beforeChange], afterChange: [...refreshSite.afterChange, en.afterChange] },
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
    {
      type: 'tabs',
      tabs: [
        {
          label: { ar: 'البيانات', en: 'Details' },
          fields: [
            {
              type: 'row',
              fields: [
                { name: 'name', type: 'text', required: true, localized: true, label: { ar: 'اسم المطوّر', en: 'Name (Arabic)' } },
                { name: 'nameEn', type: 'text', label: 'Name (English)', admin: { className: 'ys-ltr' } },
                { name: 'foundedYear', type: 'number', min: 1900, max: 2100, label: { ar: 'سنة التأسيس', en: 'Founded' } },
                { name: 'dldNumber', type: 'text', label: { ar: 'رقم التسجيل في دائرة الأراضي', en: 'DLD registration no.' } },
              ],
            },
            { name: 'logo', type: 'upload', relationTo: 'media', label: { ar: 'اللوجو', en: 'Logo' } },
            { name: 'cover', type: 'upload', relationTo: 'media', label: { ar: 'صورة الغلاف', en: 'Cover image' } },
            { name: 'shortDescription', type: 'textarea', localized: true, maxLength: 300, label: { ar: 'وصف مختصر', en: 'Short description (Arabic)' } },
            { name: 'shortDescriptionEn', type: 'textarea', maxLength: 300, label: 'Short description (English)', admin: { className: 'ys-ltr' } },
            // Ahmed: no links that take the client away from the site, so the website is kept but never shown.
            { name: 'website', type: 'text', admin: { hidden: true } },
          ],
        },
        {
          label: { ar: 'تفاصيل أكتر', en: 'More details' },
          fields: [
            more({ ar: 'المقر والنبذة', en: 'Headquarters & about' }, [
              arCard([
                { name: 'headquarters', type: 'text', localized: true, label: { ar: 'المقر', en: 'Headquarters (Arabic)' }, admin: { placeholder: 'دبي، الإمارات' } },
                { name: 'description', type: 'richText', localized: true, label: { ar: 'نبذة مفصلة', en: 'About (Arabic)' } },
              ]),
              enCard([
                { name: 'headquartersEn', type: 'text', label: 'Headquarters', admin: { placeholder: 'Dubai, UAE' } },
                { name: 'descriptionEn', type: 'richText', label: 'About' },
              ]),
            ]),
            more('SEO', [{ ...slugField('name'), admin: {} } as any, seoFieldsEn, seoAutoField]),
          ],
        },
      ],
    },
  ],
}
