import type { CollectionConfig } from 'payload'
import { githubLogin } from '../endpoints/githubLogin'
import { confirmPassword } from '../endpoints/confirmPassword'
import { plainHttpCookie } from '../auth/plainHttpCookie'
import { adminOnly, adminOnlyField, isAdmin, sectionOptions, selfOrAdmin } from '../access'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: { singular: { ar: 'مستخدم', en: 'User' }, plural: { ar: 'المستخدمين', en: 'Users' } },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'email', 'role', 'permissions'],
    group: { ar: 'الإعدادات', en: 'Settings' },
    hidden: ({ user }) => !isAdmin(user as any),
    // one simple page (list + add/edit/delete in a popup), like the old dashboard
    components: { views: { list: { Component: '/components/admin/StaffManager#StaffManager' } } },
  },
  // Staff log in with a username (no e-mail needed); the manager can still use e-mail.
  auth: {
    loginWithUsername: { allowEmailLogin: true, requireEmail: false, requireUsername: false },
    strategies: [plainHttpCookie],
  },
  endpoints: [githubLogin, confirmPassword],
  access: {
    create: adminOnly,
    read: selfOrAdmin,
    update: selfOrAdmin,
    delete: adminOnly,
  },
  fields: [
    { name: 'name', type: 'text', required: true, label: { ar: 'الاسم', en: 'Name' } },
    { name: 'phone', type: 'text', label: { ar: 'الموبايل', en: 'Phone' }, admin: { hidden: true } },
    {
      name: 'passwordHelper',
      type: 'ui',
      admin: { components: { Field: '/components/admin/PasswordMaker#PasswordMaker' } },
    },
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
        { label: { ar: 'مطوّر (حساب شركة تطوير)', en: 'Developer account' }, value: 'developer' },
      ],
    },
    {
      name: 'developer',
      type: 'relationship',
      relationTo: 'developers',
      label: { ar: 'شركة التطوير', en: 'Developer company' },
      access: { create: adminOnlyField, update: adminOnlyField },
      admin: {
        condition: (data) => data?.role === 'developer',
      },
      validate: (v: unknown, { siblingData }: { siblingData: { role?: string } }) => (siblingData?.role === 'developer' && !v ? 'اختار شركة التطوير' : true),
    },
    {
      name: 'permissions',
      type: 'select',
      hasMany: true,
      label: { ar: 'الأقسام المسموحة للموظف', en: 'Allowed sections' },
      defaultValue: [],
      access: { create: adminOnlyField, update: adminOnlyField },
      options: [...sectionOptions],
      admin: {
        components: { Field: '/components/admin/PermissionChips#PermissionChips' },
        condition: (data) => data?.role === 'staff',
      },
    },
    {
      name: 'active',
      type: 'checkbox',
      defaultValue: true,
      label: { ar: 'الحساب شغال', en: 'Active' },
      access: { create: adminOnlyField, update: adminOnlyField },
      admin: { position: 'sidebar' },
    },
  ],
  hooks: {
    // a conversation belongs to its employee or developer: it goes with the account (the database refuses the delete otherwise)
    beforeDelete: [
      async ({ id, req }) => {
        await req.payload.delete({ collection: 'messages', where: { thread: { equals: id } }, overrideAccess: true, req })
      },
    ],
    beforeLogin: [
      ({ user }) => {
        if (user?.active === false) throw new Error('الحساب ده متوقف. كلّم المدير.')
      },
    ],
  },
}
