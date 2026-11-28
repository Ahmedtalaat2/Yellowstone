import type { CollectionConfig } from 'payload'
import { adminOnly, adminOnlyField, hiddenUnless, leadsScope } from '../access'

export const leadServiceOptions = [
  { label: { ar: 'شراء', en: 'Buy' }, value: 'buy' },
  { label: { ar: 'استثمار', en: 'Invest' }, value: 'invest' },
  { label: { ar: 'إيجار', en: 'Rent' }, value: 'rent' },
  { label: { ar: 'بيع عقار', en: 'Sell' }, value: 'sell' },
  { label: { ar: 'إدارة أملاك', en: 'Property management' }, value: 'manage' },
  { label: { ar: 'استشارة', en: 'Advice' }, value: 'advice' },
]

export const Leads: CollectionConfig = {
  slug: 'leads',
  labels: { singular: { ar: 'عميل محتمل', en: 'Lead' }, plural: { ar: 'العملاء المحتملون', en: 'Leads' } },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'service', 'project', 'source', 'leadStatus', 'createdAt'],
    listSearchableFields: ['name', 'phone', 'email'],
    group: { ar: 'العملاء', en: 'CRM' },
    hidden: hiddenUnless('leads_all', 'leads_own'),
  },
  access: {
    create: () => true,
    read: leadsScope,
    update: leadsScope,
    delete: adminOnly,
  },
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        const url = process.env.N8N_LEAD_WEBHOOK_URL
        if (operation !== 'create' || !url) return doc
        try {
          await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET || '' },
            body: JSON.stringify({ event: 'lead.created', lead: doc }),
          })
        } catch (err) {
          req.payload.logger.error({ err, msg: 'n8n lead webhook failed' })
        }
        return doc
      },
    ],
  },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, label: { ar: 'الاسم', en: 'Name' } },
        { name: 'phone', type: 'text', required: true, label: { ar: 'الموبايل', en: 'Phone' } },
        { name: 'email', type: 'email', label: { ar: 'الإيميل', en: 'Email' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'service', type: 'select', label: { ar: 'الخدمة المطلوبة', en: 'Service' }, options: leadServiceOptions },
        { name: 'project', type: 'relationship', relationTo: 'projects', label: { ar: 'المشروع', en: 'Project' } },
        { name: 'property', type: 'relationship', relationTo: 'properties', label: { ar: 'العقار', en: 'Property' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'budget', type: 'text', label: { ar: 'الميزانية', en: 'Budget' } },
        { name: 'preferredArea', type: 'text', label: { ar: 'المنطقة المفضلة', en: 'Preferred area' } },
        { name: 'preferredTime', type: 'text', label: { ar: 'أفضل وقت للتواصل', en: 'Best time' } },
      ],
    },
    { name: 'message', type: 'textarea', label: { ar: 'الرسالة', en: 'Message' } },
    {
      name: 'source',
      type: 'select',
      defaultValue: 'website',
      label: { ar: 'المصدر', en: 'Source' },
      options: [
        { label: { ar: 'فورم الموقع', en: 'Website form' }, value: 'website' },
        { label: { ar: 'طلب معاينة', en: 'Viewing request' }, value: 'viewing' },
        { label: { ar: 'تحميل بروشور', en: 'Brochure' }, value: 'brochure' },
        { label: { ar: 'ترشيحات', en: 'Recommendations' }, value: 'recommendations' },
        { label: { ar: 'واتساب', en: 'WhatsApp' }, value: 'whatsapp' },
        { label: { ar: 'إنستجرام', en: 'Instagram' }, value: 'instagram' },
      ],
    },
    { name: 'pageUrl', type: 'text', label: { ar: 'الصفحة', en: 'Page' }, admin: { readOnly: true } },
    {
      type: 'row',
      fields: [
        { name: 'utmSource', type: 'text', admin: { readOnly: true } },
        { name: 'utmCampaign', type: 'text', admin: { readOnly: true } },
      ],
    },
    {
      name: 'leadStatus',
      type: 'select',
      defaultValue: 'new',
      label: { ar: 'حالة العميل', en: 'Status' },
      admin: { position: 'sidebar' },
      options: [
        { label: { ar: 'جديد', en: 'New' }, value: 'new' },
        { label: { ar: 'تم التواصل', en: 'Contacted' }, value: 'contacted' },
        { label: { ar: 'مهتم', en: 'Interested' }, value: 'interested' },
        { label: { ar: 'تم تحديد معاينة', en: 'Viewing booked' }, value: 'viewing' },
        { label: { ar: 'تم إغلاق الصفقة', en: 'Deal closed' }, value: 'won' },
        { label: { ar: 'غير مهتم', en: 'Not interested' }, value: 'lost' },
      ],
    },
    { name: 'assignedTo', type: 'relationship', relationTo: 'users', label: { ar: 'مسؤول المبيعات', en: 'Assigned to' }, admin: { position: 'sidebar' }, access: { update: adminOnlyField } },
    { name: 'notes', type: 'textarea', label: { ar: 'ملاحظات داخلية', en: 'Internal notes' }, admin: { position: 'sidebar' } },
  ],
}
