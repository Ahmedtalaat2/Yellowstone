import type { CollectionConfig, FieldAccess } from 'payload'
import { adminOnly, canSection, hiddenUnless, isStaff } from '../access'
import { refreshSite } from '../hooks/refreshSite'

const staffOnly: FieldAccess = ({ req }) => isStaff(req.user)

/** «الوسطاء»: the company's own brokers, typed in by hand. Shown on the market page and on «من نحن». */
export const Brokers: CollectionConfig = {
  slug: 'brokers',
  hooks: refreshSite,
  labels: { singular: { ar: 'وسيط', en: 'Broker' }, plural: { ar: 'الوسطاء', en: 'Brokers' } },
  admin: { hidden: hiddenUnless('settings'), useAsTitle: 'name', group: { ar: 'المحتوى', en: 'Content' }, defaultColumns: ['name', 'role', 'brn', 'phone', 'active'] },
  defaultSort: 'createdAt',
  access: {
    create: canSection('settings'),
    update: canSection('settings'),
    delete: adminOnly,
    read: ({ req }) => (isStaff(req.user) ? true : { active: { equals: true } }),
  },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: { ar: 'الاسم', en: 'Name' } },
    { name: 'role', type: 'text', localized: true, label: { ar: 'المنصب', en: 'Role' }, admin: { components: { Cell: '/components/admin/BrokerCells#PlainCell' } } },
    { name: 'brn', type: 'text', label: { ar: 'رقم الوسيط (BRN)', en: 'Broker number (BRN)' }, admin: { components: { Cell: '/components/admin/BrokerCells#PlainCell' } } },
    // contact details stay inside the dashboard
    { name: 'phone', type: 'text', label: { ar: 'الموبايل', en: 'Phone' }, admin: { components: { Cell: '/components/admin/BrokerCells#PlainCell' } }, access: { read: staffOnly } },
    { name: 'email', type: 'email', label: { ar: 'الإيميل', en: 'Email' }, access: { read: staffOnly } },
    { name: 'active', type: 'checkbox', defaultValue: true, index: true, label: { ar: 'يظهر في الموقع', en: 'Shown on the site' }, admin: { components: { Cell: '/components/admin/BrokerCells#ActiveCell' } } },
    { name: 'photo', type: 'upload', relationTo: 'media', label: { ar: 'الصورة', en: 'Photo' } },
  ],
}
