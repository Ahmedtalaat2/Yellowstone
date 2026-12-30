import type { CollectionConfig, FieldAccess } from 'payload'
import { adminOnly, canSection, hiddenUnless, isStaff } from '../access'
import { refreshSite } from '../hooks/refreshSite'

const staffOnly: FieldAccess = ({ req }) => isStaff(req.user)

/** What a team member can speak, named in the site's language. */
export const spokenLanguages = [
  { label: { ar: 'العربية', en: 'Arabic' }, value: 'ar' },
  { label: { ar: 'الإنجليزية', en: 'English' }, value: 'en' },
  { label: { ar: 'الهندية', en: 'Hindi' }, value: 'hi' },
  { label: { ar: 'الأردية', en: 'Urdu' }, value: 'ur' },
  { label: { ar: 'الروسية', en: 'Russian' }, value: 'ru' },
  { label: { ar: 'الفرنسية', en: 'French' }, value: 'fr' },
  { label: { ar: 'الصينية', en: 'Chinese' }, value: 'zh' },
  { label: { ar: 'الفارسية', en: 'Persian' }, value: 'fa' },
  { label: { ar: 'التركية', en: 'Turkish' }, value: 'tr' },
  { label: { ar: 'الألمانية', en: 'German' }, value: 'de' },
  { label: { ar: 'الإسبانية', en: 'Spanish' }, value: 'es' },
  { label: { ar: 'الإيطالية', en: 'Italian' }, value: 'it' },
  { label: { ar: 'البرتغالية', en: 'Portuguese' }, value: 'pt' },
  { label: { ar: 'الأوكرانية', en: 'Ukrainian' }, value: 'uk' },
  { label: { ar: 'الفلبينية', en: 'Filipino' }, value: 'tl' },
  { label: { ar: 'المالايالامية', en: 'Malayalam' }, value: 'ml' },
  { label: { ar: 'البنغالية', en: 'Bengali' }, value: 'bn' },
]

/** «فريق العمل»: the company's own people, typed in by hand. Shown on the home page, on «من نحن» and on the market page. */
export const Brokers: CollectionConfig = {
  slug: 'brokers',
  hooks: refreshSite,
  labels: { singular: { ar: 'عضو فريق', en: 'Team member' }, plural: { ar: 'فريق العمل', en: 'Team' } },
  admin: { hidden: hiddenUnless('settings'), useAsTitle: 'name', group: { ar: 'المحتوى', en: 'Content' }, defaultColumns: ['name', 'role', 'languages', 'sortOrder', 'active'] },
  defaultSort: ['sortOrder', 'createdAt'],
  access: {
    create: canSection('settings'),
    update: canSection('settings'),
    delete: adminOnly,
    read: ({ req }) => (isStaff(req.user) ? true : { active: { equals: true } }),
  },
  fields: [
    { name: 'name', type: 'text', required: true, localized: true, label: { ar: 'الاسم', en: 'Name' } },
    { name: 'role', type: 'text', localized: true, label: { ar: 'المنصب', en: 'Role' }, admin: { components: { Cell: '/components/admin/BrokerCells#PlainCell' } } },
    { name: 'languages', type: 'select', hasMany: true, label: { ar: 'اللغات', en: 'Languages' }, options: spokenLanguages },
    { name: 'sortOrder', type: 'number', label: { ar: 'الترتيب', en: 'Order' }, admin: { components: { Cell: '/components/admin/BrokerCells#PlainCell' } } },
    { name: 'brn', type: 'text', label: { ar: 'رقم الوسيط (BRN)', en: 'Broker number (BRN)' }, admin: { components: { Cell: '/components/admin/BrokerCells#PlainCell' } } },
    // contact details stay inside the dashboard
    { name: 'phone', type: 'text', label: { ar: 'الموبايل', en: 'Phone' }, admin: { components: { Cell: '/components/admin/BrokerCells#PlainCell' } }, access: { read: staffOnly } },
    { name: 'email', type: 'email', label: { ar: 'الإيميل', en: 'Email' }, access: { read: staffOnly } },
    { name: 'active', type: 'checkbox', defaultValue: true, index: true, label: { ar: 'يظهر في الموقع', en: 'Shown on the site' }, admin: { components: { Cell: '/components/admin/BrokerCells#ActiveCell' } } },
    { name: 'bio', type: 'textarea', localized: true, maxLength: 220, label: { ar: 'نبذة', en: 'About' } },
    { name: 'photo', type: 'upload', relationTo: 'media', label: { ar: 'الصورة', en: 'Photo' } },
  ],
}
