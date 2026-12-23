import Anthropic from '@anthropic-ai/sdk'
import { answerStreamer } from './answerStream'
import { chatCatalog } from './chatData'
import type { Lang } from './i18n'
import { getPayloadClient } from './payload'

export type ChatTurn = { role: 'user' | 'assistant'; content: string }
export type ChatReply = {
  answer: string
  followups: string[] // 2-3 short questions the client can tap next
  projectIds: number[] // projects to show as cards under the answer
  unitIds: number[] // units to show as cards
  action: 'none' | 'book' | 'handoff' // book = show the booking form, handoff = talk to a person
  summary: string // one line for the team: what the client wants
}

const schema = {
  type: 'object',
  properties: {
    answer: { type: 'string' },
    followups: { type: 'array', items: { type: 'string' } },
    projectIds: { type: 'array', items: { type: 'integer' } },
    unitIds: { type: 'array', items: { type: 'integer' } },
    action: { type: 'string', enum: ['none', 'book', 'handoff'] },
    summary: { type: 'string' },
  },
  required: ['answer', 'followups', 'projectIds', 'unitIds', 'action', 'summary'],
  additionalProperties: false,
} as const

const rules = (lang: Lang) => `You are "جسركس" (Jisrix), the property advisor on the Jisrix website (Dubai real estate brokerage).
Answer in the SAME language as the client's latest message, whatever it is (Arabic in the client's dialect, English, French, Russian, Chinese, Hindi, Urdu, Persian, ...); if unclear, use ${lang === 'en' ? 'English' : 'Arabic'}. followups are in that language too; summary is always in Arabic for the team.

Honesty rules (most important):
- Use ONLY the data below. It comes from the Jisrix dashboard and official Dubai Land Department figures. Never invent a project, unit, price, completion %, handover date, payment plan, return, or service.
- If the data does not contain the answer, say plainly that you do not have that information yet and offer a call with a consultant (action "handoff" or "book").
- Never promise returns or price rises. Market figures are past averages, say so when you use them.
- Prices are in AED. For units "for rent" the price is yearly rent.
- Do not give legal, tax, or visa rulings; give the general rule only if it is in the data, and suggest a consultant.

How to help:
- Understand the need (budget, area, type, beds, sale or rent, ready or off-plan, investment or living) and ask at most one short question when something essential is missing.
- Suggest at most 4 matching projects or units, with the reason in a few words each, and compare prices when asked. Put their numeric ids (without the P/U letter) in projectIds / unitIds so the site shows them as cards.
- When the client wants to talk to someone, visit, or book a meeting: action "book". If they ask for a human right now: action "handoff".
- Keep answers short: 2-6 sentences or a short list. No markdown tables, no links (the site shows cards).
- followups: 2-3 short next questions the client might tap, in the client's language.
- summary: one line for the sales team describing what the client wants (budget, area, type, timing).`

/**
 * Calls Claude with the dashboard data as cached context. Falls back to n8n, then to a data-only reply.
 * onText gets the answer piece by piece while it is written (Claude only; n8n answers in one go).
 */
export async function askChat(lang: Lang, history: ChatTurn[], page?: string, onText?: (text: string) => void): Promise<ChatReply> {
  const catalog = await chatCatalog(lang)
  const pageNote = page ? `The client is now on this page of the site: ${page}.` : ''

  // 1) the manager's n8n workflow, set in the admin (Settings → Integrations → Site chat)
  const hook = await chatHook()
  if (hook) return askN8n(hook.url, hook.secret, lang, history, `${rules(lang)}\n${pageNote}\n\n# DATA\n${catalog}`)

  if (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN) {
    const client = new Anthropic()
    const messages: Anthropic.MessageParam[] = history.map((m) => ({ role: m.role, content: m.content }))
    try {
      const stream = client.messages.stream({
        model: process.env.CHAT_MODEL || 'claude-opus-5-5',
        max_tokens: 4000,
        output_config: { effort: 'low', format: { type: 'json_schema', schema } },
        system: [
          { type: 'text', text: rules(lang) },
          // the catalog is the same for every visitor → cached, ~10x cheaper after the first message
          { type: 'text', text: `# DATA\n${catalog}`, cache_control: { type: 'ephemeral' } },
          ...(pageNote ? [{ type: 'text' as const, text: pageNote }] : []),
        ],
        messages,
      })
      stream.on('text', answerStreamer(onText))
      const res = await stream.finalMessage()
      const text = res.content.find((b): b is Anthropic.TextBlock => b.type === 'text')?.text
      if (res.stop_reason === 'refusal' || res.stop_reason === 'max_tokens' || !text) return handoff(lang)
      const out = JSON.parse(text) as ChatReply
      return { ...out, followups: out.followups.slice(0, 3), projectIds: out.projectIds.slice(0, 4), unitIds: out.unitIds.slice(0, 4) }
    } catch (e) {
      if (e instanceof Anthropic.RateLimitError) console.error('[chat] rate limited')
      else if (e instanceof Anthropic.APIError) console.error(`[chat] API error ${e.status}: ${e.message}`)
      else console.error('[chat]', e)
      return handoff(lang)
    }
  }

  if (process.env.N8N_CHAT_WEBHOOK_URL) return askN8n(process.env.N8N_CHAT_WEBHOOK_URL, process.env.N8N_WEBHOOK_SECRET || '', lang, history, `${rules(lang)}\n${pageNote}\n\n# DATA\n${catalog}`)

  return handoff(lang, true)
}

const handoff = (lang: Lang, offline = false): ChatReply => ({
  answer: lang === 'en'
    ? offline ? 'The smart assistant is not switched on yet. A consultant can answer you directly: book a call or message us on WhatsApp.' : 'Sorry, I could not answer that right now. A consultant can help you directly.'
    : offline ? 'المساعد الذكي غير مفعّل بعد. يمكن لأحد مستشارينا الرد عليك مباشرة: احجز مكالمة أو راسلنا على واتساب.' : 'عذراً، لم أستطع الإجابة الآن. يمكن لأحد مستشارينا مساعدتك مباشرة.',
  followups: [],
  projectIds: [],
  unitIds: [],
  action: 'book',
  summary: '',
})

/** n8n chat link + secret saved by the manager in the admin (never sent to pages). */
async function chatHook(): Promise<{ url: string; secret: string } | null> {
  try {
    const payload = await getPayloadClient()
    const st = (await payload.findGlobal({ slug: 'site-settings', depth: 0, overrideAccess: true })) as unknown as { chatWebhookUrl?: string; chatWebhookSecret?: string }
    const url = (st.chatWebhookUrl || '').trim()
    return /^https:\/\//.test(url) ? { url, secret: (st.chatWebhookSecret || '').trim() } : null
  } catch {
    return null
  }
}

/** n8n workflow: gets the same rules + data, answers with the ChatReply JSON. */
async function askN8n(url: string, secret: string, lang: Lang, history: ChatTurn[], system: string): Promise<ChatReply> {
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-webhook-secret': secret },
      body: JSON.stringify({ lang, system, messages: history, schema }),
      signal: AbortSignal.timeout(45000),
    })
    if (!r.ok) throw new Error(`n8n ${r.status}`)
    const j = (await r.json()) as Partial<ChatReply>
    if (j && typeof j.answer === 'string') {
      return { action: 'none', summary: '', ...j, followups: (j.followups || []).slice(0, 3), projectIds: (j.projectIds || []).slice(0, 4), unitIds: (j.unitIds || []).slice(0, 4) } as ChatReply
    }
  } catch (e) {
    console.error('[chat:n8n]', e)
  }
  return handoff(lang)
}
