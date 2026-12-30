import { createHmac, timingSafeEqual } from 'crypto'
import type { Payload } from 'payload'
import { chatHook } from './chatHook'

/** Voice in the chat: the n8n workflow next to the chat one (…/jisrix-chat → …/jisrix-voice, same secret). */
const hookFor = async () => {
  const hook = await chatHook()
  const url = hook?.url.replace(/jisrix-chat\/?$/, 'jisrix-voice')
  return hook && url && url !== hook.url ? { url, secret: hook.secret } : null
}

export const MAX_AUDIO = 3 * 1024 * 1024
const EXT: Record<string, string> = { 'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/ogg': 'ogg', 'audio/mpeg': 'mp3', 'audio/wav': 'wav', 'audio/x-m4a': 'm4a' }
export const audioExt = (type: string) => EXT[type.split(';')[0].trim().toLowerCase()]

// Only answers the chat itself wrote are read aloud, so nobody can use the site as a free speech service.
const mac = (text: string) => createHmac('sha256', process.env.PAYLOAD_SECRET || 'dev').update(`say:${text}`).digest('base64url')
export const signAnswer = mac
export const answerSigned = (text: string, sig: string) => { const a = Buffer.from(mac(text)), b = Buffer.from(sig); return a.length === b.length && timingSafeEqual(a, b) }

// Monthly ceiling, counted in the database so a new deploy does not reset it.
const PER_CHAR = 40 / 1e6 // ElevenLabs v4 turbo
const PER_SECOND = 0.0045 / 60 // gpt-transcribe
export const voiceCap = () => Number(process.env.VOICE_MONTHLY_USD) || 50
const monthKey = () => `voice:${new Date().toISOString().slice(0, 7)}`
const spent = async (payload: Payload) => (await payload.kv.get<{ usd: number }>(monthKey()))?.usd || 0
export const voiceOpen = async (payload: Payload) => (await spent(payload)) < voiceCap()
const charge = async (payload: Payload, usd: number) => { try { await payload.kv.set(monthKey(), { usd: (await spent(payload)) + usd }) } catch (err) { payload.logger.error({ err, msg: 'voice usage' }) } }

/** Languages the listening model may be told to expect; any other code would make it refuse the recording. */
const HEARD = new Set(['ar', 'en', 'fr', 'de', 'es', 'it', 'pt', 'ru', 'zh', 'hi', 'ur', 'fa', 'tr', 'ja', 'ko'])

export async function hear(payload: Payload, file: Blob, seconds: number, lang = 'ar'): Promise<string | null> {
  const hook = await hookFor()
  const ext = audioExt(file.type)
  if (!hook || !ext) return null
  const form = new FormData()
  form.set('event', 'hear')
  form.set('lang', HEARD.has(lang) ? lang : 'ar') // the language used so far: a hint, so a noisy recording is not taken for another language
  form.set('audio', new File([file], `voice.${ext}`, { type: file.type.split(';')[0] }))
  try {
    const r = await fetch(hook.url, { method: 'POST', headers: { 'x-webhook-secret': hook.secret }, body: form, signal: AbortSignal.timeout(30e3) })
    if (!r.ok) throw new Error(`n8n ${r.status}`)
    const j = (await r.json()) as { text?: string }
    await charge(payload, Math.max(1, seconds) * PER_SECOND)
    return String(j.text || '').trim().slice(0, 1000)
  } catch (err) { payload.logger.error({ err, msg: 'voice: listening failed' }); return null }
}

export async function say(payload: Payload, text: string): Promise<ArrayBuffer | null> {
  const hook = await hookFor()
  if (!hook) return null
  try {
    const r = await fetch(hook.url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-webhook-secret': hook.secret }, body: JSON.stringify({ event: 'say', text }), signal: AbortSignal.timeout(30e3) })
    if (!r.ok || !(r.headers.get('content-type') || '').startsWith('audio/')) throw new Error(`n8n ${r.status} ${r.headers.get('content-type')}`)
    const out = await r.arrayBuffer()
    if (out.byteLength < 500) throw new Error('empty audio')
    await charge(payload, text.length * PER_CHAR)
    return out
  } catch (err) { payload.logger.error({ err, msg: 'voice: speaking failed' }); return null }
}
