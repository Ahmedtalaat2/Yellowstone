import type { CollectionConfig } from 'payload'
import { adminOnly, adminOnlyField, hiddenUnless, leadsScope } from '../access'

export const Leads: CollectionConfig = {
  slug: 'leads',
  labels: { singular: { ar: 'ليد', en: 'Lead' }, plural: { ar: 'الليدز', en: 'Leads' } },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'project', 'source', 'leadStatus', 'createdAt'],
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
    { name: 'project', type: 'relationship', relationTo: 'projects', label: { ar: 'المشروع', en: 'Project' } },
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
        { label: { ar: 'اتواصلنا', en: 'Contacted' }, value: 'contacted' },
        { label: { ar: 'معاينة متحددة', en: 'Viewing booked' }, value: 'viewing' },
        { label: { ar: 'تفاوض', en: 'Negotiation' }, value: 'negotiation' },
        { label: { ar: 'اتقفل ✅', en: 'Won' }, value: 'won' },
        { label: { ar: 'مش مهتم', en: 'Lost' }, value: 'lost' },
      ],
    },
    { name: 'assignedTo', type: 'relationship', relationTo: 'users', label: { ar: 'مسؤول المبيعات', en: 'Assigned to' }, admin: { position: 'sidebar' }, access: { update: adminOnlyField } },
    { name: 'notes', type: 'textarea', label: { ar: 'ملاحظات داخلية', en: 'Internal notes' }, admin: { position: 'sidebar' } },
  ],
}
