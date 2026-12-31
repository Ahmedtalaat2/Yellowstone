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

/**
 * The one look of every client mail: navy top with the wordmark, a white card, a quiet footer.
 * Tables and inline styles only, no pictures: mail apps drop style sheets and hide images until the client allows them.
 */
function wrap(lang: string, title: string, body: string, preview = '', links = true) {
  const en = lang === 'en', site = siteUrl(en ? '/en' : '/')
  const font = en ? "'Segoe UI',Roboto,Helvetica,Arial,sans-serif" : "'Segoe UI',Tahoma,Arial,sans-serif"
  const link = 'color:#5B6B82;text-decoration:underline'
  return `<!doctype html><html lang="${en ? 'en' : 'ar'}" dir="${en ? 'ltr' : 'rtl'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${title}</title></head>
<body style="margin:0;padding:0;background:#E9EFF7">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="#E9EFF7" style="background:#E9EFF7;font-family:${font}">
<tr><td align="center" bgcolor="#07234B" style="background:#07234B;background-image:radial-gradient(ellipse 60% 95% at 78% 0%,#1D4C8F,rgba(29,76,143,0)),linear-gradient(#0B2E61,#07234B);padding:38px 16px 36px">
<div style="color:#fff;font-size:27px;line-height:1;font-weight:700;letter-spacing:.24em;direction:ltr">JISRIX</div>
<div style="color:#A9BCD8;font-size:10px;line-height:1;letter-spacing:.42em;margin-top:9px;direction:ltr">REAL ESTATE</div>
</td></tr>
<tr><td align="center" style="padding:0 14px;background-image:linear-gradient(#07234B 56px,#E9EFF7 56px)">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#fff;border-radius:20px;box-shadow:0 14px 40px rgba(7,35,75,.13)">
<tr><td style="padding:36px 30px 32px;color:#3D4A5C;font-size:15px;line-height:1.65">
<h1 style="margin:0 0 10px;font-size:23px;line-height:1.3;font-weight:700;color:#07234B">${title}</h1>${body}</td></tr></table>
</td></tr>
<tr><td align="center" style="padding:26px 20px 38px;color:#5B6B82;font-size:12px;line-height:1.8">
${en ? 'Jisrix Real Estate, Dubai' : 'جسركس العقارية، دبي'}${links ? `<br>
<a href="${esc(site)}" style="${link}">${en ? 'Visit the website' : 'زيارة الموقع'}</a> &nbsp;·&nbsp; <a href="${esc(siteUrl(en ? '/en/privacy' : '/privacy'))}" style="${link}">${en ? 'Privacy policy' : 'سياسة الخصوصية'}</a>` : ''}
</td></tr></table></body></html>`
}

/** Turns an event into one or more mails. Staff events go to the sender mailbox itself. */
export function build(event: string, d: Record<string, unknown>, staff: string): Mail[] {
  const en = d.lang === 'en'
  if (event === 'member.otp') {
    // Ahmed: account mails are in English, tidy, like the big companies'
    const code = esc(d.code), mins = Number(d.minutes) || 10
    return [{ to: String(d.email), subject: `${code} is your Jisrix verification code`,
      text: `Your Jisrix verification code: ${d.code}\n\nIt works for ${mins} minutes and can be used once.\nNever share this code. Jisrix will never ask you for it.\nIf you did not ask for it, you can ignore this e-mail.`,
      html: wrap('en', 'Confirm your e-mail', `<p style="margin:0 0 22px">Enter this code on the Jisrix website to sign in as <b style="color:#07234B">${esc(d.email)}</b>.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" bgcolor="#F3F7FC" style="background:#F3F7FC;border:1px solid #DCE6F2;border-radius:14px;padding:22px 8px"><span style="font-family:'SF Mono',Consolas,Menlo,monospace;font-size:36px;line-height:1.1;font-weight:700;letter-spacing:.26em;margin-right:-.26em;color:#07234B">${code}</span></td></tr></table>
<p style="margin:14px 0 0;text-align:center;font-size:13px;color:#5B6B82">Works for ${mins} minutes, one time only.</p>
<p style="margin:26px 0 0;padding-top:20px;border-top:1px solid #E8EEF5;font-size:13px;color:#5B6B82"><b style="color:#07234B">Keep this code private.</b> Jisrix will never ask you for it by phone or message. If you did not ask for it, you can ignore this e-mail and nothing will change.</p>`, `Your code works for ${mins} minutes. Never share it.`, false) }] // no links: a code mail with a link looks like phishing to mail filters
  }
  if (event === 'member.welcome') {
    const title = 'Welcome to Jisrix'
    const line = 'Your account is ready. Save the projects you like and we will tell you when their prices change. The advisor on our website remembers what you are looking for, on any device.'
    const unsub = d.unsubscribe ? `<p style="margin:24px 0 0;font-size:12px"><a href="${esc(d.unsubscribe)}" style="color:#5B6B82">Unsubscribe</a></p>` : ''
    return [{ to: String(d.email), subject: title, text: `${title}\n${line}`, html: wrap('en', title, `<p style="margin:0">${line}</p><p style="margin:24px 0 0"><a href="${esc(siteUrl('/en/projects'))}" style="background:#FF5E14;color:#fff;text-decoration:none;font-weight:600;padding:13px 24px;border-radius:12px;display:inline-block">Browse projects</a></p>${unsub}`) }]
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
