import type { CollectionConfig } from 'payload'
import { adminOnly, canSection, hiddenUnless } from '../access'

export const bookingStatusOptions = [
  { label: { ar: 'جاي', en: 'Upcoming' }, value: 'upcoming' },
  { label: { ar: 'اتعمل', en: 'Done' }, value: 'done' },
  { label: { ar: 'اتلغى', en: 'Cancelled' }, value: 'cancelled' },
  { label: { ar: 'ماحضرش', en: 'No-show' }, value: 'noshow' },
]

/** الاستشارات: every booked appointment (from the site form, the chat, or added by staff). Synced to the calendar by n8n. */
export const Consultations: CollectionConfig = {
  slug: 'consultations',
  labels: { singular: { ar: 'استشارة', en: 'Consultation' }, plural: { ar: 'الاستشارات', en: 'Consultations' } },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'startsAt', 'advisor', 'status', 'project', 'source'],
    listSearchableFields: ['name', 'phone', 'email'],
    group: { ar: 'العملاء', en: 'Clients' },
    hidden: hiddenUnless('clients'),
    components: { beforeList: ['/components/admin/ClientsTabs#ClientsTabs'] },
  },
  access: { create: canSection('clients'), read: canSection('clients', 'leads_all'), update: canSection('clients'), delete: adminOnly },
  timestamps: true,
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'name', type: 'text', required: true, label: { ar: 'الاسم', en: 'Name' } },
        { name: 'phone', type: 'text', label: { ar: 'الموبايل', en: 'Phone' } },
        { name: 'email', type: 'email', label: { ar: 'الإيميل', en: 'Email' } },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'startsAt', type: 'date', required: true, index: true, label: { ar: 'الميعاد', en: 'Time' }, admin: { date: { pickerAppearance: 'dayAndTime', timeIntervals: 30, displayFormat: 'EEE d MMM yyyy, HH:mm' } } },
        { name: 'minutes', type: 'number', defaultValue: 30, min: 15, max: 180, label: { ar: 'المدة (دقيقة)', en: 'Minutes' } },
        { name: 'mode', type: 'select', defaultValue: 'call', label: { ar: 'نوعها', en: 'Type' }, options: [{ label: { ar: 'مكالمة', en: 'Call' }, value: 'call' }, { label: { ar: 'فيديو', en: 'Video' }, value: 'video' }, { label: { ar: 'في المكتب', en: 'Office' }, value: 'office' }, { label: { ar: 'معاينة', en: 'Viewing' }, value: 'viewing' }] },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'project', type: 'relationship', relationTo: 'projects', label: { ar: 'المشروع', en: 'Project' } },
        { name: 'property', type: 'relationship', relationTo: 'properties', label: { ar: 'الوحدة', en: 'Unit' } },
      ],
    },
    { name: 'topic', type: 'textarea', label: { ar: 'عايز يتكلم في إيه', en: 'Topic' } },
    { name: 'chatSummary', type: 'textarea', label: { ar: 'ملخص كلامه مع المساعد الذكي', en: 'Chat summary' }, admin: { readOnly: true, condition: (d) => Boolean(d?.chatSummary) } },
    { name: 'status', type: 'select', defaultValue: 'upcoming', index: true, options: bookingStatusOptions, label: { ar: 'الحالة', en: 'Status' }, admin: { position: 'sidebar' } },
    { name: 'advisor', type: 'relationship', relationTo: 'users', label: { ar: 'المستشار', en: 'Advisor' }, admin: { position: 'sidebar', description: { ar: 'بعدين: الإيجنت هيوزّع المواعيد', en: 'Later: an agent assigns' } } },
    { name: 'source', type: 'select', defaultValue: 'site', options: [{ label: { ar: 'فورم الموقع', en: 'Site form' }, value: 'site' }, { label: { ar: 'المساعد الذكي', en: 'Chat' }, value: 'chat' }, { label: { ar: 'الفريق', en: 'Staff' }, value: 'staff' }], label: { ar: 'المصدر', en: 'Source' }, admin: { position: 'sidebar' } },
    { name: 'member', type: 'relationship', relationTo: 'members', label: { ar: 'العميل المسجّل', en: 'Member' }, admin: { position: 'sidebar' } },
    { name: 'lead', type: 'relationship', relationTo: 'leads', label: { ar: 'الليد', en: 'Lead' }, admin: { position: 'sidebar' } },
    { name: 'notes', type: 'textarea', label: { ar: 'ملاحظات داخلية', en: 'Notes' }, admin: { position: 'sidebar' } },
    { name: 'calendarEventId', type: 'text', admin: { hidden: true } },
    { name: 'manageToken', type: 'text', index: true, admin: { hidden: true }, access: { read: () => false } },
    { name: 'reminderSentAt', type: 'date', admin: { hidden: true } },
  ],
}
