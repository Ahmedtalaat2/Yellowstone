import type { CollectionSlug, Field, FieldHook, Where } from 'payload'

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
  async ({ value, data, collection, originalDoc, req }) => {
    if (typeof value === 'string' && value.length) return toSlug(value)
    const src = data?.[fallback]
    const made = typeof src === 'string' ? toSlug(src) : src && typeof src === 'object' ? toSlug(src.en || src.ar || '') : ''
    if (!made) return value
    // a link the site writes by itself never clashes with another page: name, name-2, name-3…
    let slug = made
    for (let n = 2; collection && n < 100; n++) {
      const where: Where = { slug: { equals: slug }, ...(originalDoc?.id ? { id: { not_equals: originalDoc.id } } : {}) }
      const { totalDocs } = await req.payload.count({ collection: collection.slug as CollectionSlug, where, overrideAccess: true, req })
      if (!totalDocs) break
      slug = `${made}-${n}`
    }
    return slug
  }

export const slugField = (fallback = 'title'): Field => ({
  name: 'slug',
  type: 'text',
  index: true,
  unique: true,
  label: { ar: 'رابط الصفحة (slug)', en: 'Slug' },
  admin: {
    position: 'sidebar',
  },
  hooks: { beforeValidate: [formatSlug(fallback)] },
})

/** the SEO part with English inputs beside the Arabic ones (collections that use englishSync) */
export const seoFieldsEn: Field = {
  name: 'seo',
  type: 'group',
  label: { ar: 'إعدادات SEO', en: 'SEO' },
  fields: [
    { name: 'serpPreview', type: 'ui', admin: { components: { Field: '/components/admin/SeoPreview#SeoPreview' } } },
    { name: 'metaTitle', type: 'text', localized: true, label: { ar: 'عنوان جوجل بالعربي (60 حرف)', en: 'Meta title (Arabic)' }, maxLength: 70 },
    { name: 'metaTitleEn', type: 'text', label: { ar: 'عنوان جوجل بالإنجليزي (60 حرف)', en: 'Meta title (English)' }, maxLength: 70, admin: { className: 'ys-ltr' } },
    { name: 'metaDescription', type: 'textarea', localized: true, label: { ar: 'وصف جوجل بالعربي (155 حرف)', en: 'Meta description (Arabic)' }, maxLength: 170 },
    { name: 'metaDescriptionEn', type: 'textarea', label: { ar: 'وصف جوجل بالإنجليزي (155 حرف)', en: 'Meta description (English)' }, maxLength: 170, admin: { className: 'ys-ltr' } },
    { name: 'ogImage', type: 'upload', relationTo: 'media', label: { ar: 'صورة المشاركة', en: 'Share image' } },
  ],
}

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
