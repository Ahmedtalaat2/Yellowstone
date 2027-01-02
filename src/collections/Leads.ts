import { allow, clientIp } from '../lib/security'
import { APIError, type CollectionConfig } from 'payload'
import { latinDigits } from '../lib/contact'
import { adminOnly, adminOnlyField, hiddenUnless, leadsScope, staffReq } from '../access'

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
  labels: { singular: { ar: 'ليد', en: 'Lead' }, plural: { ar: 'الليدز', en: 'Leads' } },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'phone', 'service', 'project', 'source', 'leadStatus', 'createdAt'],
    listSearchableFields: ['name', 'phone', 'email'],
    group: { ar: 'العملاء', en: 'Clients' },
    components: { beforeList: ['/components/admin/ClientsTabs#ClientsTabs'] },
    hidden: hiddenUnless('leads_all', 'leads_own'),
  },
  endpoints: [
    {
      // POST /api/leads/wa { kind, id, page } — a visitor tapped a WhatsApp button: keep it as a lead
      path: '/wa',
      method: 'post',
      handler: async (req) => {
        if (!allow('wa', clientIp(req), 6, 10 * 60 * 1000)) return Response.json({ ok: true })
        let b: Record<string, unknown> = {}
        try { b = (await req.json?.()) || {} } catch {}
        const id = Number(b.id)
        const kind = String(b.kind || '')
        const page = String(b.page || '').slice(0, 300)
        const data: Record<string, unknown> = { name: 'زائر ضغط واتساب', phone: '—', source: 'whatsapp', service: 'buy', pageUrl: page, leadStatus: 'new' }
        let what = page
        if (Number.isInteger(id) && id > 0 && (kind === 'property' || kind === 'project')) {
          const doc = await req.payload.findByID({ collection: kind === 'property' ? 'properties' : 'projects', id, depth: 0, overrideAccess: true, disableErrors: true, select: { title: true, purpose: true } as never })
          if (doc) {
            data[kind] = id
            what = String((doc as { title?: string }).title || page)
            if ((doc as { purpose?: string }).purpose === 'rent') data.service = 'rent'
          }
        }
        const member = (req.user as { collection?: string; email?: string; name?: string } | null)
        if (member?.collection === 'members') {
          data.email = member.email
          if (member.name) data.name = member.name
        }
        data.message = `ضغط زرار واتساب على: ${what}. الرقم هيوصل في رسالة الواتساب نفسها.`
        await req.payload.create({ collection: 'leads', data: data as never, overrideAccess: true })
        return Response.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } })
      },
    },
  ],
  access: {
    // the public forms can send a few leads per visitor; staff are not limited
    create: ({ req }) => staffReq(req) || allow('lead', clientIp(req), 5, 10 * 60 * 1000),
    read: leadsScope,
    update: leadsScope,
    delete: adminOnly,
  },
  hooks: {
    beforeChange: [
      ({ data, operation, req }) => {
        if (operation !== 'create' || staffReq(req)) return data
        // a visitor can only fill the form fields, never the internal ones
        const clean: Record<string, unknown> = {}
        const text = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : undefined)
        for (const k of ['name', 'phone', 'email', 'budget', 'preferredArea', 'preferredTime', 'pageUrl', 'utmSource', 'utmCampaign'] as const) clean[k] = text(data?.[k], 200)
        // '—' is the site's own record of a WhatsApp tap, which has no number
        if (clean.phone !== '—' && latinDigits(String(clean.phone || '')).replace(/\D/g, '').length < 7) throw new APIError('phone', 400, undefined, true)
        clean.message = text(data?.message, 2000)
        for (const k of ['service', 'source', 'project', 'property'] as const) if (data?.[k] != null) clean[k] = data[k]
        clean.leadStatus = 'new'
        return clean
      },
    ],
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
        { label: { ar: 'المساعد الذكي', en: 'Smart chat' }, value: 'chat' },
        { label: { ar: 'حجز استشارة', en: 'Booking' }, value: 'booking' },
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
