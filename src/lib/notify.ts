import type { Payload } from 'payload'
import nodemailer from 'nodemailer'

/**
 * Everything that goes out by e-mail.
 * 1. If the manager filled "Email sending" in Site settings (sender + Gmail App Password), the site sends it itself.
 * 2. Otherwise, if N8N_EMAIL_WEBHOOK_URL is set, we POST the event to n8n, which picks the template and sends it.
 * Events: member.otp, member.welcome, price.drop, booking.created, booking.moved, booking.cancelled, booking.reminder,
 * dev.request, dev.request.decided, team.chat.unread.
 */
export async function notifyN8n(payload: Payload, event: string, data: Record<string, unknown>) {
  if (await sendByMail(payload, event, data)) return true
  const url = process.env.N8N_EMAIL_WEBHOOK_URL
  if (!url) {
    payload.logger.info(`[mail:${event}] not sent (no sender set)`)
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

type Mail = { to: string; subject: string; text: string; html: string }

const esc = (v: unknown) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string)

/** Simple branded mail body (inline styles: mail apps ignore style sheets). */
function wrap(lang: string, title: string, body: string) {
  const dir = lang === 'en' ? 'ltr' : 'rtl'
  return `<div dir="${dir}" style="font-family:Tahoma,Arial,sans-serif;background:#F4F8FB;padding:28px 12px">
<div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;overflow:hidden;border:1px solid #e6eaf0">
<div style="background:#07234B;color:#fff;padding:18px 24px;font-size:20px;font-weight:700;letter-spacing:.08em">JISRIX</div>
<div style="padding:24px;color:#1A1A1A;font-size:15px;line-height:1.7"><h2 style="margin:0 0 12px;font-size:19px;color:#07234B">${title}</h2>${body}</div>
</div></div>`
}

/** Turns an event into one or more mails. Staff events go to the sender mailbox itself. */
function build(event: string, d: Record<string, unknown>, staff: string): Mail[] {
  const en = d.lang === 'en'
  if (event === 'member.otp') {
    const title = en ? 'Your sign-in code' : 'كود الدخول'
    const line = en ? `Your code is valid for ${d.minutes || 10} minutes.` : `الكود صالح لمدة ${d.minutes || 10} دقايق.`
    const code = esc(d.code)
    return [{ to: String(d.email), subject: en ? `${code} is your Jisrix code` : `${code} كود الدخول إلى جسركس`,
      text: `${title}: ${d.code}\n${line}`,
      html: wrap(String(d.lang), title, `<div style="font-size:34px;font-weight:700;letter-spacing:.3em;color:#FF5E14;direction:ltr;text-align:center;margin:10px 0 16px">${code}</div><p style="margin:0;color:#656565">${line}</p>`) }]
  }
  if (event === 'member.welcome') {
    const title = en ? 'Welcome to Jisrix' : 'أهلاً بك في جسركس'
    const line = en ? 'Your account is ready. Save the projects you like and we will tell you when their prices change.' : 'حسابك جاهز. احفظ المشاريع اللي تعجبك، وهنبلغك لما أسعارها تتغيّر.'
    const unsub = d.unsubscribe ? `<p style="margin:18px 0 0;font-size:12px"><a href="${esc(d.unsubscribe)}" style="color:#8A95A6">${en ? 'Unsubscribe' : 'إلغاء الاشتراك'}</a></p>` : ''
    return [{ to: String(d.email), subject: title, text: `${title}\n${line}`, html: wrap(String(d.lang), title, `<p style="margin:0">${line}</p>${unsub}`) }]
  }
  // anything else: a short notice with the details
  const to = Array.isArray(d.to) ? (d.to as { email?: string }[]).map((x) => x.email).filter(Boolean).join(',') : typeof d.email === 'string' && event.startsWith('booking.') ? d.email : staff
  const rows = Object.entries(d).filter(([k, v]) => !['to', 'lang'].includes(k) && v != null && v !== '' && typeof v !== 'object').map(([k, v]) => `<tr><td style="color:#8A95A6;padding:3px 10px 3px 0">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')
  const title = en ? `Notice: ${event}` : `إشعار من الموقع: ${event}`
  return [{ to: String(to || staff), subject: title, text: `${title}\n${JSON.stringify(d)}`, html: wrap(String(d.lang || 'ar'), title, `<table style="font-size:14px">${rows}</table>`) }]
}

async function sendByMail(payload: Payload, event: string, data: Record<string, unknown>) {
  let user = '', pass = ''
  try {
    const s = (await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })) as unknown as { smtpUser?: string; smtpPass?: string }
    user = (s.smtpUser || '').trim()
    pass = (s.smtpPass || '').replace(/\s+/g, '')
  } catch { return false }
  if (!user || !pass) return false
  const host = user.toLowerCase().endsWith('@gmail.com') || user.toLowerCase().endsWith('@googlemail.com') ? 'smtp.gmail.com' : process.env.SMTP_HOST || 'smtp.gmail.com'
  const tx = nodemailer.createTransport({ host, port: 465, secure: true, auth: { user, pass }, connectionTimeout: 10000 })
  try {
    for (const m of build(event, data, user)) {
      if (!m.to) continue
      await tx.sendMail({ from: { name: 'Jisrix', address: user }, to: m.to, subject: m.subject, text: m.text, html: m.html })
    }
    return true
  } catch (err) {
    payload.logger.error({ err, msg: `mail ${event} failed` })
    return false
  }
}

/** Calls from n8n back into the site carry the same shared secret. */
export const fromN8n = (headers: Headers) => {
  const s = process.env.N8N_WEBHOOK_SECRET
  return Boolean(s) && headers.get('x-webhook-secret') === s
}

export const siteUrl = (path = '') => `${(process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '')}${path}`
