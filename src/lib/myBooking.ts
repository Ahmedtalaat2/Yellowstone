import type { Payload } from 'payload'
import { contactIn, emailKey, phoneKey, type Contact } from './contact'
import { allow } from './security'
import { siteUrl } from './notify'

type Any = Record<string, any>
/** What the client sees of a booking that is already there. The link to change it goes only to a signed-in owner. */
export type Mine = { startsAt: string; manage?: string }

/** Upcoming consultations of a signed-in member (own bookings, or booked with their confirmed e-mail) or under a phone / e-mail. */
export async function upcomingOf(payload: Payload, who: { member?: Any | null; phone?: string; email?: string }, lang = 'ar'): Promise<Mine[]> {
  const phone = phoneKey(who.phone), email = emailKey(who.email)
  if (!who.member && !phone && !email) return []
  const res = await payload.find({
    collection: 'consultations', limit: 1000, depth: 0, sort: 'startsAt', overrideAccess: true, showHiddenFields: true,
    where: { and: [{ status: { equals: 'upcoming' } }, { startsAt: { greater_than: new Date(Date.now() - 30 * 60e3).toISOString() } }] },
    select: { startsAt: true, phone: true, email: true, member: true, manageToken: true } as never,
  })
  return (res.docs as Any[]).flatMap((c) => {
    const owner = who.member && (c.member === who.member.id || (c.email && emailKey(c.email) === emailKey(who.member.email)))
    if (!owner && !(phone && phoneKey(c.phone) === phone) && !(email && emailKey(c.email) === email)) return []
    return [{ startsAt: new Date(c.startsAt).toISOString(), ...(owner && c.manageToken ? { manage: siteUrl(`${lang === 'en' ? '/en' : ''}/booking/${c.manageToken}`) } : {}) }]
  }).slice(0, 5)
}

const WINDOW = 30 * 60e3
const asked = new Map<string, number>()
/** Anyone can type any number, so one visitor can look up only a few different ones. Asking again about the same one is free. */
export function mayLookUp(ip: string, c: Contact) {
  const key = `${ip}|${phoneKey(c.phone)}|${emailKey(c.email)}`, now = Date.now()
  if (now - (asked.get(key) || 0) < WINDOW) return true
  if (!allow('find-booking', ip, 5, WINDOW)) return false
  if (asked.size > 5000) for (const [k, t] of asked) if (now - t > WINDOW) asked.delete(k)
  asked.set(key, now)
  return true
}

const when = (iso: string) => `${new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true }).format(new Date(iso))} (Dubai time)`
const list = (m: Mine[]) => m.map((b) => when(b.startsAt)).join('; ')

/** What the assistant may know about this client's own appointments, looked up before it answers. */
export async function clientBookings(payload: Payload, { member, history, ip, lang }: { member: Any | null; history: { role: string; content: string }[]; ip: string; lang: string }): Promise<{ note: string; mine: Mine[] }> {
  const lines = [`Now: ${when(new Date().toISOString())}.`]
  const own = member ? await upcomingOf(payload, { member }, lang) : []
  if (member) lines.push(`SIGNED IN on the site. Upcoming consultations in their account: ${own.length ? list(own) : 'none'}.`)
  else lines.push('NOT signed in on the site.')
  let mine = own
  const contact = own.length ? null : history.filter((m) => m.role === 'user').map((m) => contactIn(m.content)).filter(Boolean).pop()
  if (contact) {
    if (!mayLookUp(ip, contact)) lines.push('LOOKUP: refused, too many different numbers were tried. If they ask about an appointment, tell them to message us on WhatsApp.')
    else {
      mine = await upcomingOf(payload, contact, lang)
      lines.push(`LOOKUP of the ${contact.email ? 'e-mail' : 'phone number'} they wrote: ${mine.length ? `upcoming consultation: ${list(mine)}` : 'no upcoming consultation under it'}.`)
    }
  } else if (!own.length) lines.push('LOOKUP: they have not written a phone number or e-mail yet.')
  return { note: `# THIS CLIENT'S APPOINTMENTS\n${lines.join('\n')}`, mine }
}
