import type { Field, FieldHook } from 'payload'

export const toSlug = (v: string) =>
  v
    .toString()
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\p{L}\p{N}-]+/gu, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

const formatSlug =
  (fallback: string): FieldHook =>
  ({ value, data }) => {
    if (typeof value === 'string' && value.length) return toSlug(value)
    const src = data?.[fallback]
    if (typeof src === 'string') return toSlug(src)
    if (src && typeof src === 'object') return toSlug(src.en || src.ar || '')
    return value
  }

export const slugField = (fallback = 'title'): Field => ({
  name: 'slug',
  type: 'text',
  index: true,
  unique: true,
  label: { ar: 'رابط الصفحة (slug)', en: 'Slug' },
  admin: {
    position: 'sidebar',
    description: { ar: 'بيتعمل أوتوماتيك من الاسم. يفضل إنجليزي قصير، مثلاً: dubai-hills-villas', en: 'Auto-generated from the title' },
  },
  hooks: { beforeValidate: [formatSlug(fallback)] },
})

export const seoFields: Field = {
  name: 'seo',
  type: 'group',
  label: { ar: 'إعدادات SEO', en: 'SEO' },
  fields: [
    { name: 'serpPreview', type: 'ui', admin: { components: { Field: '/components/admin/SeoPreview#SeoPreview' } } },
    { name: 'metaTitle', type: 'text', localized: true, label: { ar: 'عنوان جوجل (60 حرف)', en: 'Meta title' }, maxLength: 70 },
    { name: 'metaDescription', type: 'textarea', localized: true, label: { ar: 'وصف جوجل (155 حرف)', en: 'Meta description' }, maxLength: 170 },
    { name: 'ogImage', type: 'upload', relationTo: 'media', label: { ar: 'صورة المشاركة', en: 'Share image' } },
  ],
}
