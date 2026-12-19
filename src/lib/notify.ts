import type { Payload } from 'payload'

/**
 * Everything that goes out by e-mail is sent by Ahmed's n8n (SMTP), not by this server:
 * we POST an event to N8N_EMAIL_WEBHOOK_URL and n8n picks the template and sends it.
 * Events: member.otp, member.welcome, price.drop, booking.created, booking.moved, booking.cancelled, booking.reminder,
 * dev.request, dev.request.decided, team.chat.unread.
 */
export async function notifyN8n(payload: Payload, event: string, data: Record<string, unknown>) {
  const url = process.env.N8N_EMAIL_WEBHOOK_URL
  if (!url) {
    // no n8n yet (local test): show it in the server log instead
    payload.logger.info(`[n8n:${event}] ${JSON.stringify(data)}`)
    return false
  }
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-webhook-secret': process.env.N8N_WEBHOOK_SECRET || '' },
      body: JSON.stringify({ event, site: process.env.NEXT_PUBLIC_SITE_URL || '', ...data }),
      signal: AbortSignal.timeout(8000),
    })
    return r.ok
  } catch (err) {
    payload.logger.error({ err, msg: `n8n ${event} failed` })
    return false
  }
}

/** Calls from n8n back into the site carry the same shared secret. */
export const fromN8n = (headers: Headers) => {
  const s = process.env.N8N_WEBHOOK_SECRET
  return Boolean(s) && headers.get('x-webhook-secret') === s
}

export const siteUrl = (path = '') => `${(process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '')}${path}`
