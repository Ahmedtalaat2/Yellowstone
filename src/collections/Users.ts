import type { CollectionConfig } from 'payload'
import { githubLogin } from '../endpoints/githubLogin'
import { adminOnly, adminOnlyField, isAdmin, sectionOptions, selfOrAdmin } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: { ar: 'مستخدم', en: 'User' }, plural: { ar: 'المستخدمين والصلاحيات', en: 'Users' } },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'permissions'],
    group: { ar: 'الإعدادات', en: 'Settings' },
    hidden: ({ user }) => !isAdmin(user as any),
  },
  auth: true,
  endpoints: [githubLogin],
  access: {
    create: adminOnly,
    read: selfOrAdmin,
    update: selfOrAdmin,
    delete: adminOnly,
  },
  fields: [
    { name: 'name', type: 'text', required: true, label: { ar: 'الاسم', en: 'Name' } },
    { name: 'phone', type: 'text', label: { ar: 'الموبايل', en: 'Phone' } },
    {
      name: 'role',
      type: 'select',
      required: true,
      label: { ar: 'الدور', en: 'Role' },
      defaultValue: 'staff',
      access: { create: adminOnlyField, update: adminOnlyField },
      options: [
        { label: { ar: 'مدير (كل الصلاحيات)', en: 'Manager (full access)' }, value: 'admin' },
        { label: { ar: 'موظف', en: 'Staff' }, value: 'staff' },
      ],
    },
    {
      name: 'permissions',
      type: 'select',
      hasMany: true,
      label: { ar: 'الأقسام المسموحة للموظف', en: 'Allowed sections' },
      defaultValue: ['leads_own'],
      access: { create: adminOnlyField, update: adminOnlyField },
      options: [...sectionOptions],
      admin: {
        condition: (data) => data?.role !== 'admin',
        description: {
          ar: 'اختار الموظف يقدر يدخل على إيه. الحذف والمستخدمين للمدير بس.',
          en: 'Pick what this employee can open. Deleting and users are manager-only.',
        },
      },
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      label: { ar: 'الحساب شغال', en: 'Active' },
      access: { create: adminOnlyField, update: adminOnlyField },
      admin: { position: 'sidebar', description: { ar: 'شيل العلامة عشان توقف دخول الموظف من غير ما تمسحه', en: 'Untick to block login' } },
    },
  ],
  hooks: {
    beforeLogin: [
      ({ user }) => {
        if (user?.active === false) throw new Error('الحساب ده متوقف. كلّم المدير.')
      },
    ],
  },
}
