import { safeGaId, safePixelId, validUrl } from '../lib/security'
import { refreshSiteGlobal } from '../hooks/refreshSite'
import type { GlobalConfig } from 'payload'
import { canSection, hiddenUnless, isAdmin } from '../access'

export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  hooks: refreshSiteGlobal,
  label: { ar: 'إعدادات الموقع', en: 'Site settings' },
  admin: { components: { elements: { beforeDocumentControls: ['/components/admin/DocName#DocName'] } }, hidden: hiddenUnless('settings'), group: { ar: 'الإعدادات', en: 'Settings' } },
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
            { name: 'hours', type: 'text', localized: true, label: { ar: 'مواعيد العمل', en: 'Hours' }, defaultValue: 'الإثنين - السبت 9 ص - 5 م · الأحد إجازة' },
            { name: 'reraNumber', type: 'text', label: { ar: 'رقم RERA / ORN', en: 'RERA / ORN number' } },
          ],
        },
        {
          label: { ar: 'الهيرو', en: 'Hero' },
          fields: [
            { name: 'heroTitle', type: 'text', localized: true, label: { ar: 'العنوان الكبير', en: 'Title' }, defaultValue: 'استثمارك في الإمارات' },
            { name: 'heroHighlight', type: 'text', localized: true, label: { ar: 'الجزء الدهبي من العنوان', en: 'Highlighted part' }, defaultValue: 'يبدأ من هنا' },
            { name: 'heroSubtitle', type: 'textarea', localized: true, label: { ar: 'السطر اللي تحته', en: 'Subtitle' }, defaultValue: 'أحدث المشاريع من كبار المطوّرين، بخطط سداد مرنة وبيانات رسمية موثّقة.' },
            { name: 'heroImage', type: 'upload', relationTo: 'media', label: { ar: 'صورة الخلفية', en: 'Background image' } },
            { name: 'heroVideo', type: 'upload', relationTo: 'media', label: { ar: 'فيديو خلفية (اختياري)', en: 'Background video (optional)' } },
          ],
        },
        {
          label: { ar: 'من نحن', en: 'About us' },
          fields: [
            { name: 'aboutIntro', type: 'textarea', localized: true, label: { ar: 'مقدمة صفحة من نحن', en: 'About intro' } },
            { name: 'aboutStory', type: 'textarea', localized: true, label: { ar: 'قصتنا', en: 'Our story' } },
          ],
        },
        {
          label: { ar: 'السوشيال', en: 'Social' },
          fields: [
            { name: 'instagram', type: 'text', defaultValue: '', validate: validUrl },
            { name: 'facebook', type: 'text', validate: validUrl },
            { name: 'linkedin', type: 'text', validate: validUrl },
            { name: 'youtube', type: 'text', validate: validUrl },
            { name: 'tiktok', type: 'text', validate: validUrl },
          ],
        },
        {
          // الربط: tracking ids, e-mail sending, DLD. Manager only, and opens only after the manager types the password again.
          label: { ar: 'الربط', en: 'Integrations' },
          fields: [
            { name: 'integrationsLock', type: 'ui', admin: { components: { Field: '/components/admin/IntegrationsLock#IntegrationsLock' } } },
            { name: 'gaId', type: 'text', label: 'Google Analytics 4 ID', access: { update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) }, validate: (v: unknown) => !v || safeGaId(String(v)) ? true : 'G-XXXXXXX' },
            { name: 'metaPixelId', type: 'text', label: 'Meta Pixel ID', access: { update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) }, validate: (v: unknown) => !v || safePixelId(String(v)) ? true : '123456789' },
            // E-mail sending (login codes, welcome mails, alerts) through the manager's mailbox (Gmail App Password for now).
            // Only the manager can see or change these; they are never sent to the public site.
            {
              type: 'collapsible',
              label: { ar: 'إرسال الإيميلات', en: 'Email sending' },
              admin: { initCollapsed: false },
              fields: [
                { name: 'smtpUser', type: 'email', label: { ar: 'إيميل الإرسال', en: 'Sender email' }, access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) } },
                { name: 'smtpPass', type: 'text', label: 'App Password', access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) }, admin: { components: { Field: '/components/admin/SecretField#SecretField' } } },
                { name: 'mailStatus', type: 'text', label: { ar: 'آخر إرسال', en: 'Last e-mail' }, admin: { readOnly: true }, access: { read: ({ req }) => isAdmin(req.user as never), update: () => false, create: () => false } },
              ],
            },
            // Site chat (جسركس) through the manager's n8n workflow. Only the manager can see or change these.
            {
              type: 'collapsible',
              label: { ar: 'شات الموقع (n8n)', en: 'Site chat (n8n)' },
              admin: { initCollapsed: false },
              fields: [
                { name: 'chatWebhookUrl', type: 'text', label: { ar: 'رابط شات n8n', en: 'n8n chat webhook URL' }, access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) }, validate: (v: unknown) => !v || /^https:\/\/[^\s]+$/.test(String(v)) ? true : 'https://…' },
                { name: 'chatWebhookSecret', type: 'text', label: { ar: 'كلمة سر الشات', en: 'Chat secret' }, access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) }, admin: { components: { Field: '/components/admin/SecretField#SecretField' } } },
              ],
            },
            // Quick sign-in for site clients with Google / Apple (next to the e-mail code). Manager only; never sent to the site.
            {
              type: 'collapsible',
              label: { ar: 'دخول العملاء بجوجل وأبل', en: 'Client sign-in with Google and Apple' },
              admin: { initCollapsed: false },
              fields: [
                { name: 'googleClientId', type: 'text', label: 'Google Client ID', access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) } },
                { name: 'googleClientSecret', type: 'text', label: 'Google Client Secret', access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) }, admin: { components: { Field: '/components/admin/SecretField#SecretField' } } },
                { name: 'appleClientId', type: 'text', label: 'Apple Services ID', access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) } },
                { name: 'appleTeamId', type: 'text', label: 'Apple Team ID', access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) } },
                { name: 'appleKeyId', type: 'text', label: 'Apple Key ID', access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) } },
                { name: 'applePrivateKey', type: 'textarea', label: 'Apple Private Key (.p8)', access: { read: ({ req }) => isAdmin(req.user as never), update: ({ req }) => isAdmin(req.user as never), create: ({ req }) => isAdmin(req.user as never) } },
              ],
            },
            // Dubai Pulse (official Dubai Government open data): market figures update on their own once a week.
            // Only the manager can see or change these two; they are never sent to the public site.
            {
              type: 'collapsible',
              label: { ar: 'ربط أرقام السوق (Dubai Pulse)', en: 'Market data link (Dubai Pulse)' },
              admin: { initCollapsed: false },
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
    // moved to the «الوسطاء» section (collections/Brokers.ts); the old rows are kept, not shown
    { name: 'team', type: 'array', admin: { hidden: true }, access: { read: ({ req }) => isAdmin(req.user as never) }, fields: [
      { name: 'name', type: 'text', localized: true, required: true },
      { name: 'role', type: 'text', localized: true },
      { name: 'brn', type: 'text' },
      { name: 'photo', type: 'upload', relationTo: 'media' },
    ] },
  ],
}
