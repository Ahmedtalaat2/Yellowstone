import { getPayloadClient } from './payload'

/** n8n chat link + secret saved by the manager in the admin (never sent to pages). */
export async function chatHook(): Promise<{ url: string; secret: string } | null> {
  try {
    const payload = await getPayloadClient()
    const st = (await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })) as unknown as { chatWebhookUrl?: string; chatWebhookSecret?: string }
    const url = (st.chatWebhookUrl || '').trim()
    if (/^https:\/\//.test(url)) return { url, secret: (st.chatWebhookSecret || '').trim() }
  } catch {}
  return process.env.N8N_CHAT_WEBHOOK_URL ? { url: process.env.N8N_CHAT_WEBHOOK_URL, secret: process.env.N8N_WEBHOOK_SECRET || '' } : null
}
