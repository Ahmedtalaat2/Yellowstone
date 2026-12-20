import { safeGaId, safePixelId, validUrl } from '../lib/security'
import { refreshSiteGlobal } from '../hooks/refreshSite'
import type { GlobalConfig } from 'payload'
import { canSection, hiddenUnless, isAdmin } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  hooks: refreshSiteGlobal,
  label: { ar: 'إعدادات الموقع', en: 'Site settings' },
  admin: { hidden: hiddenUnless('settings'), group: { ar: 'الإعدادات', en: 'Settings' } },
  access: { read: () => true, update: canSection('settings') },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: { ar: 'التواصل', en: 'Contact' },
          fields: [
            { name: 'phone', type: 'text', label: { ar: 'رقم التليفون', en: 'Phone' }, defaultValue: '+971 4 000 0000' },
            { name: 'phone2', type: 'text', label: { ar: 'رقم تاني', en: 'Phone 2' }, defaultValue: '+971 50 000 0000' },
            { name: 'whatsapp', type: 'text', label: { ar: 'رقم الواتساب (أرقام بس)', en: 'WhatsApp (digits only)' }, defaultValue: '971500000000' },
            { name: 'email', type: 'email', label: { ar: 'الإيميل', en: 'Email' }, defaultValue: 'info@jisrix.com' },
            { name: 'address', type: 'text', localized: true, label: { ar: 'العنوان', en: 'Address' }, defaultValue: 'برج تجريبي، الدور 10، مكتب 1001، الخليج التجاري، دبي' },
            { name: 'hours', type: 'text', localized: true, label: { ar: 'مواعيد العمل', en: 'Hours' }, defaultValue: 'الإثنين - الجمعة 10 ص - 7 م · السبت والأحد 10 ص - 1 م' },
            { name: 'reraNumber', type: 'text', label: { ar: 'رقم RERA / ORN', en: 'RERA / ORN number' } },
          ],
        },
        {
          label: { ar: 'الهيرو', en: 'Hero' },
          fields: [
            { name: 'heroTitle', type: 'text', localized: true, label: { ar: 'العنوان الكبير', en: 'Title' }, defaultValue: 'استثمارك في الإمارات' },
            { name: 'heroHighlight', type: 'text', localized: true, label: { ar: 'الجزء الدهبي من العنوان', en: 'Highlighted part' }, defaultValue: 'يبدأ من هنا' },
            { name: 'heroSubtitle', type: 'textarea', localized: true, label: { ar: 'السطر اللي تحته', en: 'Subtitle' }, defaultValue: 'أحدث المشاريع من كبار المطوّرين، بخطط سداد مرنة وبيانات رسمية موثّقة.' },
            { name: 'heroImage', type: 'upload', relationTo: 'media', label: { ar: 'صورة الخلفية', en: 'Background image' }, admin: { description: { ar: 'صورة جوية عالية الجودة (يفضل 2400px عرض أو أكثر)', en: 'High-res aerial photo' } } },
            { name: 'heroVideo', type: 'upload', relationTo: 'media', label: { ar: 'فيديو خلفية (اختياري)', en: 'Background video (optional)' }, admin: { description: { ar: 'لو رفعت فيديو MP4 هيظهر بدل خلفية المعالم المتحركة', en: 'Replaces the animated skyline' } } },
          ],
        },
        {
          label: { ar: 'من نحن', en: 'About us' },
          fields: [
            { name: 'aboutIntro', type: 'textarea', localized: true, label: { ar: 'مقدمة صفحة من نحن', en: 'About intro' } },
            { name: 'aboutStory', type: 'textarea', localized: true, label: { ar: 'قصتنا', en: 'Our story' }, admin: { description: { ar: 'سيب سطر فاضي بين الفقرات', en: 'Leave an empty line between paragraphs' } } },
            {
              name: 'team',
              type: 'array',
              label: { ar: 'فريق العمل', en: 'Team' },
              fields: [
                { name: 'name', type: 'text', localized: true, required: true, label: { ar: 'الاسم', en: 'Name' } },
                { name: 'role', type: 'text', localized: true, label: { ar: 'المنصب', en: 'Role' } },
                { name: 'photo', type: 'upload', relationTo: 'media', label: { ar: 'الصورة', en: 'Photo' } },
              ],
            },
          ],
        },
        {
          label: { ar: 'السوشيال والتتبع', en: 'Social & tracking' },
          fields: [
            { name: 'instagram', type: 'text', defaultValue: '', validate: validUrl },
            { name: 'facebook', type: 'text', validate: validUrl },
            { name: 'linkedin', type: 'text', validate: validUrl },
            { name: 'youtube', type: 'text', validate: validUrl },
            { name: 'tiktok', type: 'text', validate: validUrl },
            { name: 'gaId', type: 'text', label: 'Google Analytics 4 ID', validate: (v: unknown) => !v || safeGaId(String(v)) ? true : 'G-XXXXXXX' },
            { name: 'metaPixelId', type: 'text', label: 'Meta Pixel ID', validate: (v: unknown) => !v || safePixelId(String(v)) ? true : '123456789' },
            // Dubai Pulse (official Dubai Government open data): market figures update on their own once a week.
            // Only the manager can see or change these two; they are never sent to the public site.
            {
              type: 'collapsible',
              label: { ar: 'ربط أرقام السوق (Dubai Pulse)', en: 'Market data link (Dubai Pulse)' },
              admin: { initCollapsed: false, description: { ar: 'الصق المفتاح والسر اللي وصلوك على الإيميل من Dubai Pulse. بعدها أرقام السوق بتتحدّث لوحدها كل أسبوع.', en: 'Paste the API key and secret Dubai Pulse e-mailed you. Market figures then update every week.' } },
              fields: [
                { name: 'dldApiKey', type: 'text', label: 'Dubai Pulse API Key', access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) } },
                { name: 'dldApiSecret', type: 'text', label: 'Dubai Pulse API Secret', access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) }, admin: { components: { Field: '/components/admin/SecretField#SecretField' } } },
                { name: 'dldSyncStatus', type: 'text', label: { ar: 'آخر تحديث', en: 'Last update' }, admin: { readOnly: true }, access: { read: ({ req }) => isAdmin(req.user as never), update: () => false, create: () => false } },
                { name: 'dldLastSync', type: 'date', admin: { hidden: true }, access: { read: ({ req }) => isAdmin(req.user as never), update: () => false, create: () => false } },
              ],
            },
          ],
        },
      ],
    },
  ],
}
