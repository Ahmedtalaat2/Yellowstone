import type { Payload } from 'payload'
import { chatHook } from './chatHook'
import { siteUrl } from './notify'
import { endOf, type Busy } from './officeHours'

type Any = Record<string, any>
export type ChatLine = { role: 'user' | 'assistant'; content: string }
const MODES: Record<string, string> = { call: 'مكالمة', video: 'فيديو', office: 'في المكتب', viewing: 'معاينة' }

/** The bookings workflow lives next to the chat one in n8n (same secret): …/jisrix-chat → …/jisrix-booking. */
async function call(payload: Payload, body: Any, timeout: number): Promise<Any | null> {
  const hook = await chatHook()
  const url = hook?.url.replace(/jisrix-chat\/?$/, 'jisrix-booking')
  if (!hook || !url || url === hook.url) return null
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-webhook-secret': hook.secret },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeout),
    })
    if (!r.ok) throw new Error(`n8n ${r.status}`)
    return (await r.json()) as Any
  } catch (err) {
    payload.logger.error({ err, msg: `booking sync ${body.event} failed` })
    return null
  }
}

let cached: { at: number; key: string; busy: Busy[] } | null = null
/** Busy periods in Google Calendar. If it can't be reached, booking goes on with the site's own bookings only. */
export async function calendarBusy(payload: Payload, from: string, to: string, fresh = false): Promise<Busy[]> {
  const key = `${from.slice(0, 13)}|${to}`
  if (!fresh && cached && cached.key === key && Date.now() - cached.at < 30e3) return cached.busy
  const j = await call(payload, { event: 'busy', from, to }, 6000)
  if (!j?.ok || !Array.isArray(j.busy)) return []
  cached = { at: Date.now(), key, busy: j.busy }
  return j.busy
}

const forN8n = (c: Any) => ({
  id: c.id, name: c.name, phone: c.phone || '', email: c.email || '',
  startsAt: new Date(c.startsAt).toISOString(), endsAt: endOf(c.startsAt, c.minutes || 30),
  mode: c.mode, modeLabel: MODES[c.mode] || MODES.call,
  subject: [c.project, c.property].map((x) => (x && typeof x === 'object' ? x.title : '')).filter(Boolean).join(' · '),
  topic: c.topic || '', calendarEventId: c.calendarEventId || null,
  admin: siteUrl(`/admin/collections/consultations/${c.id}`),
})

export const transcript = (chat: ChatLine[]) => chat.map((m) => `${m.role === 'user' ? 'العميل' : 'جسركس'}: ${m.content}`).join('\n')

/** New booking → Google Calendar + Notion; the brief of the whole chat comes back and is saved on the booking and its lead. */
export async function syncCreated(payload: Payload, booking: Any, chat: ChatLine[] = []) {
  cached = null
  const j = await call(payload, { event: 'created', booking: forN8n(booking), messages: chat }, 60e3)
  if (!j) return
  if (!j.calendarEventId || !j.notion) payload.logger.error({ msg: `booking ${booking.id}: calendar ${j.calendarEventId ? 'ok' : 'failed'}, notion ${j.notion ? 'ok' : 'failed'}` })
  const summary = chat.length && j.brief ? `${j.brief}\n\n— المحادثة كاملة —\n${transcript(chat)}` : undefined
  await payload.update({ collection: 'consultations', id: booking.id, overrideAccess: true, data: { ...(j.calendarEventId ? { calendarEventId: String(j.calendarEventId) } : {}), ...(summary ? { chatSummary: summary } : {}) } as never })
  const lead = booking.lead && typeof booking.lead === 'object' ? booking.lead.id : booking.lead
  if (summary && lead) await payload.update({ collection: 'leads', id: lead, overrideAccess: true, data: { message: [booking.topic, summary].filter(Boolean).join('\n\n') } as never })
}

export async function syncChanged(payload: Payload, event: 'moved' | 'cancelled', booking: Any) {
  cached = null
  await call(payload, { event, booking: forN8n(booking) }, 45e3)
}

/** Runs after the client already has the answer; a failure is logged, never shown. */
export const later = (payload: Payload, job: Promise<unknown>) => { job.catch((err) => payload.logger.error({ err, msg: 'booking sync' })) }
