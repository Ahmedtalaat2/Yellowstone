import type { CollectionConfig, Payload, PayloadRequest } from 'payload'
import { foldSearch } from '../lib/fold'
import { chatTable, cleanIds, tableLang } from '../lib/chatMarket'
import { adminOnly, canSection, hiddenUnless, staffReq } from '../access'
import { allow, clientIp, tooMany } from '../lib/security'
import { fromN8n, notifyN8n, siteUrl } from '../lib/notify'
import { newToken } from '../lib/memberAuth'
import { askChat, type ChatTurn } from '../lib/chatAI'
import { mediaUrl } from '../lib/fmt'
import { endOf, freeSlots, openSlots, SLOT_MIN } from '../lib/officeHours'
import { answerSigned, audioExt, hear, MAX_AUDIO, say, signAnswer, voiceOpen } from '../lib/voice'
import { clientBookings, mayLookUp, upcomingOf } from '../lib/myBooking'
import { addToLog, cleanMemory, clientNote, remember, saveMemory } from '../lib/chatMemory'
import { latinDigits } from '../lib/contact'
import { calendarBusy, later, syncChanged, syncCreated, transcript, type ChatLine } from '../lib/bookingSync'

type Any = Record<string, any>
const noStore = { 'Cache-Control': 'no-store' }
const body = async (req: PayloadRequest): Promise<Any> => { try { return ((await req.json?.()) || {}) as Any } catch { return {} } }
const me = (req: PayloadRequest) => (req.user && (req.user as Any).collection === 'members' ? (req.user as Any) : null)
/** Free = in office hours, not booked on the site, and not busy in Google Calendar. */
async function freeTimes(payload: Payload, { fresh = false, except }: { fresh?: boolean; except?: number } = {}) {
  const all = openSlots()
  if (!all.length) return []
  const from = new Date(Date.parse(all[0]) - 3 * 3600e3).toISOString()
  const [taken, calendar] = await Promise.all([
    payload.find({ collection: 'consultations', where: { and: [{ status: { equals: 'upcoming' } }, { startsAt: { greater_than_equal: from } }] }, limit: 1000, depth: 0, overrideAccess: true, select: { startsAt: true, minutes: true } as never }),
    calendarBusy(payload, all[0], endOf(all[all.length - 1]), fresh),
  ])
  const mine = (taken.docs as Any[]).filter((c) => c.id !== except).map((c) => ({ start: new Date(c.startsAt).toISOString(), end: endOf(c.startsAt, c.minutes || SLOT_MIN) }))
  return freeSlots(all, [...mine, ...calendar])
}
/** The client's chat, as sent by the page with the booking. */
const chatLines = (v: unknown): ChatLine[] =>
  (Array.isArray(v) ? v : []).filter((m: Any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim()).slice(-60).map((m: Any) => ({ role: m.role, content: m.content.trim().slice(0, 1500) }))
const lite = (d: Any, kind: 'project' | 'property') => ({ id: d.id, kind, title: d.title, slug: d.slug, img: mediaUrl(d.heroImage, 'card') || '', price: kind === 'project' ? d.startingPrice ?? null : d.price ?? null, purpose: d.purpose })
const publicBooking = (c: Any) => ({ id: c.id, name: c.name, startsAt: c.startsAt, minutes: c.minutes, mode: c.mode, status: c.status, project: c.project && typeof c.project === 'object' ? { title: c.project.title, slug: c.project.slug } : null, property: c.property && typeof c.property === 'object' ? { title: c.property.title, slug: c.property.slug } : null })

export const bookingStatusOptions = [
  { label: { ar: 'جاي', en: 'Upcoming' }, value: 'upcoming' },
  { label: { ar: 'اتعمل', en: 'Done' }, value: 'done' },
  { label: { ar: 'اتلغى', en: 'Cancelled' }, value: 'cancelled' },
  { label: { ar: 'ماحضرش', en: 'No-show' }, value: 'noshow' },
]

/** الاستشارات: every booked appointment (from the site form, the chat, or added by staff). Synced to the calendar by n8n. */
const COMPARES = /قارن|مقارن|الفرق بين|افضل من|احسن من|compar|difference| vs |better/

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
  hooks: {
    afterChange: [
      // what the team adds, moves or cancels in the dashboard reaches Google Calendar and Notion too
      async ({ doc, previousDoc, operation, req }) => {
        if (!staffReq(req) || doc.status === undefined) return doc
        const moved = previousDoc && new Date(previousDoc.startsAt).getTime() !== new Date(doc.startsAt).getTime()
        const cancelled = doc.status === 'cancelled' && previousDoc?.status !== 'cancelled'
        // after the save is committed, so the update that stores the event id finds the booking
        if (operation === 'create') setTimeout(() => later(req.payload, req.payload.findByID({ collection: 'consultations', id: doc.id, depth: 1, overrideAccess: true }).then((c) => syncCreated(req.payload, c))), 1500)
        else if (cancelled) later(req.payload, syncChanged(req.payload, 'cancelled', doc))
        else if (moved) later(req.payload, syncChanged(req.payload, 'moved', doc))
        return doc
      },
    ],
  },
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
    { name: 'chatSummary', type: 'textarea', label: { ar: 'بريف الشات', en: 'Chat brief' }, admin: { readOnly: true, condition: (d) => Boolean(d?.chatSummary) } },
    { name: 'status', type: 'select', defaultValue: 'upcoming', index: true, options: bookingStatusOptions, label: { ar: 'الحالة', en: 'Status' }, admin: { position: 'sidebar' } },
    { name: 'advisor', type: 'relationship', relationTo: 'users', label: { ar: 'المستشار', en: 'Advisor' }, admin: { position: 'sidebar' } },
    { name: 'source', type: 'select', defaultValue: 'site', options: [{ label: { ar: 'فورم الموقع', en: 'Site form' }, value: 'site' }, { label: { ar: 'المساعد الذكي', en: 'Chat' }, value: 'chat' }, { label: { ar: 'الفريق', en: 'Staff' }, value: 'staff' }], label: { ar: 'المصدر', en: 'Source' }, admin: { position: 'sidebar' } },
    { name: 'member', type: 'relationship', relationTo: 'members', label: { ar: 'العميل المسجّل', en: 'Member' }, admin: { position: 'sidebar' } },
    { name: 'lead', type: 'relationship', relationTo: 'leads', label: { ar: 'الليد', en: 'Lead' }, admin: { position: 'sidebar' } },
    { name: 'notes', type: 'textarea', label: { ar: 'ملاحظات داخلية', en: 'Notes' }, admin: { position: 'sidebar' } },
    { name: 'calendarEventId', type: 'text', admin: { hidden: true } },
    { name: 'manageToken', type: 'text', index: true, admin: { hidden: true }, access: { read: () => false } },
    { name: 'reminderSentAt', type: 'date', admin: { hidden: true } },
  ],
  endpoints: [
    {
      // POST /api/consultations/chat { messages: [{role, content}], page, lang, memory (guests: kept in their browser), back: days away when they return } → the smart assistant's answer + cards
      path: '/chat',
      method: 'post',
      handler: async (req) => {
        if (!allow('chat', clientIp(req), 30, 10 * 60e3)) return tooMany()
        const b = await body(req)
        const lang = b.lang === 'en' ? 'en' : 'ar'
        const history: ChatTurn[] = (Array.isArray(b.messages) ? b.messages : [])
          .filter((m: Any) => (m?.role === 'user' || m?.role === 'assistant') && typeof m.content === 'string' && m.content.trim())
          .slice(-12)
          .map((m: Any) => ({ role: m.role, content: String(m.content).slice(0, 1200) }))
        const away = Number(b.back) >= 0 && b.back !== undefined && b.back !== null ? Math.min(365, Math.floor(Number(b.back))) || 1 : 0
        if (away) history.push({ role: 'user', content: '👋' })
        if (!history.length || history[history.length - 1].role !== 'user') return Response.json({ error: 'bad request' }, { status: 400 })
        while (history[0]?.role !== 'user') history.shift()
        const member = me(req)
        const memory = cleanMemory(member ? member.chatMemory : b.memory)
        const page = typeof b.page === 'string' ? b.page.slice(0, 200) : undefined
        const find = async (col: 'projects' | 'properties', ids: number[]) => (ids.length ? (await req.payload.find({ collection: col, where: { id: { in: ids } }, depth: 1, locale: lang, overrideAccess: false, limit: 4 })).docs : [])
        // one JSON object per line: {"t": "..."} pieces of the answer while it is written, then {"done": {...reply, cards}}
        const enc = new TextEncoder()
        const stream = new ReadableStream({
          async start(ctrl) {
            const send = (o: unknown) => ctrl.enqueue(enc.encode(`${JSON.stringify(o)}\n`))
            try {
              const [{ note, mine }, known] = await Promise.all([
                clientBookings(req.payload, { member, history, ip: clientIp(req), lang }),
                clientNote(req.payload, { member, memory, lang, away }),
              ])
              const reply = await askChat(lang, history, page, (t) => send({ t }), b.voice === true, [note, known.note].filter(Boolean).join('\n\n'), known.focus)
              let rows = cleanIds(reply.table)
              // a comparison of our own listings that came back as cards: the table says more
              if (!rows.length && COMPARES.test(foldSearch(history[history.length - 1].content))) rows = reply.projectIds.length > 1 ? reply.projectIds.map((i) => `P${i}`) : reply.unitIds.length > 1 ? reply.unitIds.map((i) => `U${i}`) : []
              if (rows.length) { reply.projectIds = []; reply.unitIds = [] }
              const [projects, units, table] = await Promise.all([find('projects', reply.projectIds), find('properties', reply.unitIds), chatTable(req.payload, rows, tableLang(reply.lang, lang))])
              send({ done: { ...reply, table, ...(reply.action === 'mine' && mine.length ? { bookings: mine } : {}), ...(b.voice === true ? { say: signAnswer(reply.speech || reply.answer) } : {}), cards: [...projects.map((p) => lite(p as Any, 'project')), ...units.map((u) => lite(u as Any, 'property'))] } })
              // the client has the answer; now save the chat and refresh what we know about them
              const said = history[history.length - 1].content, at = Date.now()
              const answer = { role: 'assistant' as const, content: reply.answer, at, lang: reply.lang, p: projects.map((p) => Number(p.id)), u: units.map((u) => Number(u.id)), ...(table ? { t: rows } : {}) }
              if (member) await addToLog(req.payload, member.id, [...(away ? [] : [{ role: 'user' as const, content: said, at }]), answer])
              if (!away && !reply.failed) {
                const fresh = await remember(memory, history.slice(-3))
                if (fresh !== memory) {
                  if (member) await saveMemory(req.payload, member.id, fresh)
                  try { send({ memory: fresh }) } catch {} // the page may be closed by now
                }
              }
            } catch (e) {
              console.error('[chat]', e)
              try { send({ error: true }) } catch {}
            }
            try { ctrl.close() } catch {}
          },
        })
        return new Response(stream, { headers: { ...noStore, 'Content-Type': 'application/x-ndjson; charset=utf-8', 'X-Accel-Buffering': 'no' } })
      },
    },
    {
      // POST /api/consultations/hear (form: audio, seconds) → { text }: what the client said
      path: '/hear',
      method: 'post',
      handler: async (req) => {
        if (!allow('hear', clientIp(req), 30, 10 * 60e3)) return tooMany()
        if (Number(req.headers.get('content-length') || 0) > MAX_AUDIO + 10e3) return Response.json({ error: 'big' }, { status: 413 })
        const form = await req.formData?.().catch(() => null)
        const file = form?.get('audio')
        if (!file || typeof file === 'string' || !audioExt(file.type) || file.size < 200 || file.size > MAX_AUDIO) return Response.json({ error: 'bad request' }, { status: 400 })
        if (!(await voiceOpen(req.payload))) return Response.json({ error: 'cap' }, { status: 503 })
        const text = await hear(req.payload, file, Math.min(65, Number(form?.get('seconds')) || 5), String(form?.get('lang')))
        return text === null ? Response.json({ error: 'voice' }, { status: 502 }) : Response.json({ text }, { headers: noStore })
      },
    },
    {
      // POST /api/consultations/say { text, sig } → mp3 of an answer the chat wrote (sig comes with the answer)
      path: '/say',
      method: 'post',
      handler: async (req) => {
        if (!allow('say', clientIp(req), 40, 10 * 60e3)) return tooMany()
        const b = await body(req)
        const text = typeof b.text === 'string' ? b.text : ''
        if (!text || text.length > 1500 || !answerSigned(text, String(b.sig || ''))) return Response.json({ error: 'bad request' }, { status: 400 })
        if (!(await voiceOpen(req.payload))) return Response.json({ error: 'cap' }, { status: 503 })
        const audio = await say(req.payload, text)
        return audio ? new Response(audio, { headers: { ...noStore, 'Content-Type': 'audio/mpeg' } }) : Response.json({ error: 'voice' }, { status: 502 })
      },
    },
    {
      // GET /api/consultations/slots → free 30-minute slots for the next two weeks
      path: '/slots',
      method: 'get',
      handler: async (req) => {
        if (!allow('slots', clientIp(req), 60, 10 * 60e3)) return tooMany()
        return Response.json({ slots: await freeTimes(req.payload) }, { headers: noStore })
      },
    },
    {
      // POST /api/consultations/check { phone, email } → { existing: [startsAt] }: is there already an upcoming consultation under them?
      path: '/check',
      method: 'post',
      handler: async (req) => {
        const b = await body(req)
        const who = { phone: String(b.phone || '').slice(0, 40), email: String(b.email || '').slice(0, 120) }
        if (!mayLookUp(clientIp(req), who)) return tooMany()
        return Response.json({ existing: (await upcomingOf(req.payload, { ...who, member: me(req) })).map((m) => m.startsAt) }, { headers: noStore })
      },
    },
    {
      // POST /api/consultations/book { name, phone, email, startsAt, mode, project, property, topic, chat: [{role, content}], lang, again: true when the client knows about an earlier one and wants another }
      path: '/book',
      method: 'post',
      handler: async (req) => {
        if (!allow('book', clientIp(req), 5, 30 * 60e3)) return tooMany()
        const b = await body(req)
        const lang = b.lang === 'en' ? 'en' : 'ar'
        const name = String(b.name || '').trim().slice(0, 80)
        const phone = latinDigits(String(b.phone || '')).replace(/[^\d+ ]/g, '').trim().slice(0, 20)
        const email = String(b.email || '').trim().slice(0, 120)
        const startsAt = new Date(String(b.startsAt || ''))
        if (name.length < 2 || phone.replace(/\D/g, '').length < 7 || !/^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i.test(email)) return Response.json({ error: 'fields' }, { status: 400 })
        const iso = isNaN(startsAt.getTime()) ? '' : startsAt.toISOString()
        if (!iso || !(await freeTimes(req.payload, { fresh: true })).includes(iso)) return Response.json({ error: 'slot' }, { status: 409 })
        const existing = b.again === true ? [] : await upcomingOf(req.payload, { phone, email, member: me(req) })
        if (existing.length) return Response.json({ error: 'exists', existing: existing.map((m) => m.startsAt) }, { status: 409, headers: noStore })
        const id = (v: unknown) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : undefined)
        const mode = ['call', 'video', 'office', 'viewing'].includes(b.mode) ? b.mode : 'call'
        const topic = String(b.topic || '').slice(0, 1000)
        const chat = chatLines(b.chat)
        const chatSummary = chat.length ? transcript(chat) : ''
        const member = me(req)
        const lead = await req.payload.create({ collection: 'leads', overrideAccess: true, data: { name, phone, email: email || undefined, project: id(b.project), property: id(b.property), message: [topic, chatSummary && `— ${chatSummary}`].filter(Boolean).join('\n'), source: chatSummary ? 'chat' : 'booking', status: 'new' } as never })
        const token = newToken()
        const c = await req.payload.create({ collection: 'consultations', overrideAccess: true, depth: 1, data: { name, phone, email: email || undefined, startsAt: iso, minutes: SLOT_MIN, mode, project: id(b.project), property: id(b.property), topic, chatSummary, source: chatSummary ? 'chat' : 'site', member: member?.id, lead: lead.id, manageToken: token, status: 'upcoming' } as never })
        if (member && (!member.lead || !member.name)) await req.payload.update({ collection: 'members', id: member.id, data: { lead: member.lead || lead.id, phone: member.phone || phone, name: member.name || name } as never, overrideAccess: true }).catch(() => {})
        const manage = siteUrl(`${lang === 'en' ? '/en' : ''}/booking/${token}`)
        later(req.payload, notifyN8n(req.payload, 'booking.created', { ...publicBooking(c as Any), phone, email, topic, lang, manage }))
        later(req.payload, syncCreated(req.payload, c as Any, chat))
        return Response.json({ ok: true, booking: publicBooking(c as Any), manage }, { headers: noStore })
      },
    },
    {
      // GET /api/consultations/manage?t=TOKEN → the booking (client's own link from the e-mail)
      // POST /api/consultations/manage { t, cancel: true } | { t, startsAt } → cancel or move it
      path: '/manage',
      method: 'get',
      handler: async (req) => {
        const t = String(req.searchParams?.get('t') || '')
        const c = t.length > 20 ? (await req.payload.find({ collection: 'consultations', where: { manageToken: { equals: t } }, limit: 1, depth: 1, overrideAccess: true })).docs[0] : null
        if (!c) return Response.json({ error: 'not found' }, { status: 404 })
        return Response.json({ booking: publicBooking(c as Any) }, { headers: noStore })
      },
    },
    {
      path: '/manage',
      method: 'post',
      handler: async (req) => {
        if (!allow('manage', clientIp(req), 10, 10 * 60e3)) return tooMany()
        const b = await body(req)
        const t = String(b.t || '')
        const c = t.length > 20 ? ((await req.payload.find({ collection: 'consultations', where: { manageToken: { equals: t } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] as Any) : null
        if (!c) return Response.json({ error: 'not found' }, { status: 404 })
        if (c.status !== 'upcoming') return Response.json({ error: 'closed' }, { status: 409 })
        let data: Any
        if (b.cancel) data = { status: 'cancelled' }
        else {
          const d = new Date(String(b.startsAt || ''))
          const iso = isNaN(d.getTime()) ? '' : d.toISOString()
          if (!iso || !(await freeTimes(req.payload, { fresh: true, except: c.id })).includes(iso)) return Response.json({ error: 'slot' }, { status: 409 })
          data = { startsAt: iso, reminderSentAt: null }
        }
        const u = await req.payload.update({ collection: 'consultations', id: c.id, data: data as never, overrideAccess: true, depth: 1 })
        later(req.payload, notifyN8n(req.payload, b.cancel ? 'booking.cancelled' : 'booking.moved', { ...publicBooking(u as Any), phone: c.phone, email: c.email, lang: b.lang === 'en' ? 'en' : 'ar', manage: siteUrl(`${b.lang === 'en' ? '/en' : ''}/booking/${t}`) }))
        later(req.payload, syncChanged(req.payload, b.cancel ? 'cancelled' : 'moved', u as Any))
        return Response.json({ ok: true, booking: publicBooking(u as Any) }, { headers: noStore })
      },
    },
    {
      // GET /api/consultations/due-reminders (n8n, hourly) → bookings in the next 24h that got no reminder yet
      path: '/due-reminders',
      method: 'get',
      handler: async (req) => {
        if (!fromN8n(req.headers) && !staffReq(req)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const now = new Date(), soon = new Date(Date.now() + 24 * 3600e3)
        const r = await req.payload.find({ collection: 'consultations', where: { and: [{ status: { equals: 'upcoming' } }, { startsAt: { greater_than: now.toISOString() } }, { startsAt: { less_than_equal: soon.toISOString() } }, { reminderSentAt: { exists: false } }] }, limit: 200, depth: 1, overrideAccess: true })
        return Response.json({ bookings: (r.docs as Any[]).map((c) => ({ ...publicBooking(c), phone: c.phone, email: c.email, manage: siteUrl(`/booking/${c.manageToken}`) })) }, { headers: noStore })
      },
    },
    {
      // POST /api/consultations/reminder-sent { ids: [] } (n8n) | { id, calendarEventId } (n8n, after creating the calendar event)
      path: '/reminder-sent',
      method: 'post',
      handler: async (req) => {
        if (!fromN8n(req.headers)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const b = await body(req)
        if (b.id && b.calendarEventId) {
          await req.payload.update({ collection: 'consultations', id: Number(b.id), data: { calendarEventId: String(b.calendarEventId).slice(0, 200) } as never, overrideAccess: true })
          return Response.json({ ok: true })
        }
        const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter((n: number) => Number.isInteger(n) && n > 0).slice(0, 500)
        if (ids.length) await req.payload.update({ collection: 'consultations', where: { id: { in: ids } }, data: { reminderSentAt: new Date().toISOString() } as never, overrideAccess: true })
        return Response.json({ ok: true, count: ids.length })
      },
    },
  ],
}
