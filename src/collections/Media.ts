import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, hiddenUnless } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: { ar: 'ملف', en: 'File' }, plural: { ar: 'الصور والملفات', en: 'Media' } },
  admin: { hidden: hiddenUnless('media'), group: { ar: 'المحتوى', en: 'Content' } },
  access: {
    read: () => true,
    create: canSection('media', 'projects', 'posts', 'catalog'),
    update: canSection('media', 'projects', 'posts', 'catalog'),
    delete: adminOnly,
  },
  fields: [
    { name: 'alt', type: 'text', label: { ar: 'وصف الصورة (مهم للـ SEO)', en: 'Alt text' } },
  ],
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm', 'application/pdf'],
    imageSizes: [
      { name: 'card', width: 800, height: 600, position: 'centre' },
      { name: 'hero', width: 1920, withoutEnlargement: true }, // smaller photos still get a compressed copy
      { name: 'thumb', width: 300, height: 220, position: 'centre' },
    ],
    adminThumbnail: 'thumb',
    focalPoint: true,
  },
}
