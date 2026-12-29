import type { Payload } from 'payload'
import nodemailer from 'nodemailer'
import { sql } from '@payloadcms/db-postgres'
import { pg } from './dldRecords'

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
    if (!(await hasSender(payload))) await note(payload, 'ما اتبعتش: إيميل الإرسال أو الـ App Password فاضي')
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

/** «آخر إرسال» on the integrations tab. Plain SQL: saving the whole settings here could undo what the manager is typing. */
async function note(payload: Payload, text: string) {
  const at = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', dateStyle: 'short', timeStyle: 'short' }).format(new Date())
  try { await pg(payload)?.execute(sql`UPDATE site_settings SET mail_status = ${`${text} · ${at}`.slice(0, 300)}`) } catch (err) { payload.logger.error({ err, msg: 'mail status' }) }
}

async function sender(payload: Payload) {
  const s = (await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })) as unknown as { smtpUser?: string; smtpPass?: string }
  return { user: (s.smtpUser || '').trim(), pass: (s.smtpPass || '').replace(/\s+/g, '') }
}
const hasSender = async (payload: Payload) => { try { const s = await sender(payload); return Boolean(s.user && s.pass) } catch { return false } }

const OFFLINE = ['ETIMEDOUT', 'ESOCKET', 'ECONNECTION', 'EDNS', 'ECONNREFUSED']
const reason = (e: { code?: string; responseCode?: number; message?: string }) =>
  e.code === 'EAUTH' ? 'الإيميل أو الـ App Password غلط'
    : e.code === 'EENVELOPE' ? 'عنوان المستلم اترفض'
      : OFFLINE.includes(e.code || '') ? 'السيرفر مش قادر يوصل لخدمة الإيميل'
        : String(e.responseCode || e.code || e.message || 'خطأ').slice(0, 120)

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
  if (event.startsWith('booking.') && event !== 'booking.reminder' && typeof d.email === 'string') {
    const when = new Intl.DateTimeFormat(en ? 'en-GB' : 'ar-AE', { timeZone: 'Asia/Dubai', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(new Date(String(d.startsAt)))
    const title = event === 'booking.cancelled' ? (en ? 'Your consultation is cancelled' : 'تم إلغاء استشارتك') : event === 'booking.moved' ? (en ? 'Your consultation has a new time' : 'تم تغيير ميعاد استشارتك') : en ? 'Your consultation is booked' : 'تم حجز استشارتك'
    const line = event === 'booking.cancelled' ? '' : en ? `${when} (Dubai time), 30 minutes.` : `${when} بتوقيت دبي، لمدة نصف ساعة.`
    const link = d.manage && event !== 'booking.cancelled' ? `<p style="margin:18px 0 0"><a href="${esc(d.manage)}" style="background:#FF5E14;color:#fff;text-decoration:none;padding:11px 20px;border-radius:10px;display:inline-block">${en ? 'Change or cancel' : 'تغيير الميعاد أو الإلغاء'}</a></p>` : ''
    return [{ to: d.email, subject: title, text: [title, line, event === 'booking.cancelled' ? '' : d.manage].filter(Boolean).join('\n'), html: wrap(String(d.lang), title, `<p style="margin:0">${esc(line)}</p>${link}`) }]
  }
  // anything else: a short notice with the details
  const to = Array.isArray(d.to) ? (d.to as { email?: string }[]).map((x) => x.email).filter(Boolean).join(',') : typeof d.email === 'string' && event.startsWith('booking.') ? d.email : staff
  const rows = Object.entries(d).filter(([k, v]) => !['to', 'lang'].includes(k) && v != null && v !== '' && typeof v !== 'object').map(([k, v]) => `<tr><td style="color:#8A95A6;padding:3px 10px 3px 0">${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')
  const title = en ? `Notice: ${event}` : `إشعار من الموقع: ${event}`
  return [{ to: String(to || staff), subject: title, text: `${title}\n${JSON.stringify(d)}`, html: wrap(String(d.lang || 'ar'), title, `<table style="font-size:14px">${rows}</table>`) }]
}

async function sendByMail(payload: Payload, event: string, data: Record<string, unknown>) {
  let user = '', pass = ''
  try { ({ user, pass } = await sender(payload)) } catch { return false }
  if (!user || !pass) return false
  const host = user.toLowerCase().endsWith('@gmail.com') || user.toLowerCase().endsWith('@googlemail.com') ? 'smtp.gmail.com' : process.env.SMTP_HOST || 'smtp.gmail.com'
  const open = (port: 465 | 587) => nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port === 587, auth: { user, pass }, connectionTimeout: 8000, greetingTimeout: 8000 })
  let tx = open(465)
  try {
    for (const m of build(event, data, user)) {
      if (!m.to) continue
      const mail = { from: { name: 'Jisrix', address: user }, to: m.to, subject: m.subject, text: m.text, html: m.html }
      try { await tx.sendMail(mail) } catch (err) {
        // some hosts close 465 and leave 587 open
        if (!OFFLINE.includes((err as { code?: string }).code || '')) throw err
        tx = open(587)
        await tx.sendMail(mail)
      }
    }
    await note(payload, 'اتبعت ✓')
    return true
  } catch (err) {
    payload.logger.error({ err, msg: `mail ${event} failed` })
    await note(payload, `ما اتبعتش: ${reason(err as Error)}`)
    return false
  }
}

/** Calls from n8n back into the site carry the same shared secret. */
export const fromN8n = (headers: Headers) => {
  const s = process.env.N8N_WEBHOOK_SECRET
  return Boolean(s) && headers.get('x-webhook-secret') === s
}

export const siteUrl = (path = '') => `${(process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '')}${path}`
