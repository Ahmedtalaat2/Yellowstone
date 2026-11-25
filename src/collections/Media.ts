import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: { ar: 'ملف', en: 'File' }, plural: { ar: 'الصور والملفات', en: 'Media' } },
  admin: { group: { ar: 'المحتوى', en: 'Content' } },
  access: { read: () => true },
  fields: [
    { name: 'alt', type: 'text', label: { ar: 'وصف الصورة (مهم للـ SEO)', en: 'Alt text' } },
  ],
  upload: {
    mimeTypes: ['image/*', 'video/mp4', 'video/webm', 'application/pdf'],
    imageSizes: [
      { name: 'card', width: 800, height: 600, position: 'centre' },
      { name: 'hero', width: 1920 },
      { name: 'thumb', width: 300, height: 220, position: 'centre' },
    ],
    adminThumbnail: 'thumb',
    focalPoint: true,
  },
}
