import { refreshSite } from '../hooks/refreshSite'
import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, hiddenUnless, staffReq } from '../access'
import { seoFields, slugField } from '../lib/slug'

export const postCategories = [
  { label: { ar: 'أخبار السوق', en: 'Market news' }, value: 'news' },
  { label: { ar: 'دليل المناطق', en: 'Area guides' }, value: 'guides' },
  { label: { ar: 'نصايح للمشتري', en: 'Buyer tips' }, value: 'tips' },
  { label: { ar: 'استثمار', en: 'Investment' }, value: 'investment' },
  { label: { ar: 'مشاريع جديدة', en: 'New launches' }, value: 'launches' },
]

export const Posts: CollectionConfig = {
  slug: 'posts',
  hooks: refreshSite,
  labels: { singular: { ar: 'مقال', en: 'Post' }, plural: { ar: 'المقالات', en: 'Blog' } },
  admin: {
    hidden: hiddenUnless('posts'),
    useAsTitle: 'title',
    defaultColumns: ['title', 'category', '_status', 'publishedAt'],
    group: { ar: 'المحتوى', en: 'Content' },
    preview: (doc) => `/blog/${doc?.slug ?? ''}`,
  },
  versions: { drafts: { schedulePublish: true } },
  access: {
    create: canSection('posts'),
    update: canSection('posts'),
    delete: adminOnly,
    read: ({ req }) => (staffReq(req) ? true : { _status: { equals: 'published' } }),
  },
  defaultSort: '-publishedAt',
  fields: [
    { name: 'title', type: 'text', required: true, localized: true, label: { ar: 'العنوان', en: 'Title' } },
    { name: 'cover', type: 'upload', relationTo: 'media', label: { ar: 'صورة الغلاف', en: 'Cover' } },
    { name: 'excerpt', type: 'textarea', localized: true, maxLength: 240, label: { ar: 'مقدمة قصيرة', en: 'Excerpt' } },
    { name: 'content', type: 'richText', localized: true, label: { ar: 'المحتوى', en: 'Content' } },
    { name: 'relatedProjects', type: 'relationship', relationTo: 'projects', hasMany: true, label: { ar: 'مشاريع مرتبطة', en: 'Related projects' } },
    seoFields,
    slugField('title'),
    { name: 'category', type: 'select', options: postCategories, defaultValue: 'news', label: { ar: 'القسم', en: 'Category' }, admin: { position: 'sidebar' } },
    {
      name: 'publishedAt',
      type: 'date',
      label: { ar: 'تاريخ النشر', en: 'Published at' },
      admin: { position: 'sidebar', date: { pickerAppearance: 'dayAndTime' } },
      hooks: {
        beforeChange: [({ value, siblingData }) => (siblingData?._status === 'published' && !value ? new Date().toISOString() : value)],
      },
    },
    { name: 'author', type: 'relationship', relationTo: 'users', label: { ar: 'الكاتب', en: 'Author' }, admin: { position: 'sidebar' } },
  ],
}
