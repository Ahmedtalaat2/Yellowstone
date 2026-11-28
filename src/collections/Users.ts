import type { CollectionConfig } from 'payload'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: { ar: 'مستخدم', en: 'User' }, plural: { ar: 'المستخدمين والصلاحيات', en: 'Users' } },
  admin: { useAsTitle: 'email', group: { ar: 'الإعدادات', en: 'Settings' } },
  auth: true,
  fields: [
    { name: 'name', type: 'text', label: { ar: 'الاسم', en: 'Name' } },
    {
      name: 'role',
      type: 'select',
      label: { ar: 'الصلاحية', en: 'Role' },
      defaultValue: 'editor',
      options: [
        { label: { ar: 'مدير', en: 'Admin' }, value: 'admin' },
        { label: { ar: 'محرر محتوى', en: 'Editor' }, value: 'editor' },
        { label: { ar: 'مبيعات', en: 'Sales' }, value: 'sales' },
      ],
    },
  ],
}
