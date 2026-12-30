import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, hiddenUnless, isDashUser } from '../access'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: { singular: { ar: 'ملف', en: 'File' }, plural: { ar: 'الصور والملفات', en: 'Media' } },
  admin: { hidden: hiddenUnless('media'), group: { ar: 'المحتوى', en: 'Content' } },
  access: {
    read: () => true,
    // anyone in the dashboard can upload: photos for drafts, files in the chat
    create: ({ req }) => isDashUser(req.user),
    update: canSection('media', 'projects', 'properties', 'posts', 'catalog'),
    delete: adminOnly,
  },
  fields: [
    { name: 'alt', type: 'text', label: { ar: 'وصف الصورة (مهم للـ SEO)', en: 'Alt text' } },
  ],
  upload: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'image/gif', 'video/mp4', 'video/webm', 'application/pdf'],
    imageSizes: [
      { name: 'card', width: 800, height: 600, position: 'centre', formatOptions: { format: 'webp', options: { quality: 80 } } },
      { name: 'hero', width: 1920, withoutEnlargement: true, formatOptions: { format: 'webp', options: { quality: 82 } } }, // smaller photos still get a compressed copy
      { name: 'portrait', width: 640, height: 800, position: 'top', formatOptions: { format: 'webp', options: { quality: 82 } } }, // people
      { name: 'thumb', width: 300, height: 220, position: 'centre', formatOptions: { format: 'webp', options: { quality: 75 } } },
    ],
    adminThumbnail: 'thumb',
    // the browser keeps photos for a week, so a second visit shows them at once (each one is fetched from storage far away)
    modifyResponseHeaders: ({ headers }) => {
      headers.set('Cache-Control', 'public, max-age=604800, stale-while-revalidate=86400')
      return headers
    },
    focalPoint: true,
  },
}
