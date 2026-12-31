import { memberDashboard, memberUpdates, missingFields } from '../lib/memberDashboard'
import type { CollectionConfig, PayloadRequest } from 'payload'
import { allow, clientIp, tooMany } from '../lib/security'
import { adminOnly, canSection, hiddenUnless, isStaff } from '../access'
import { clearMemberCookie, hashCode, makeMemberToken, memberCookie, memberStrategy, newCode, newToken } from '../lib/memberAuth'
import { computeInterests, interestScore, type Interests } from '../lib/interests'
import { addToLog, cleanLog, cleanMemory, forgetChat, saveMemory, showLog, type LogLine } from '../lib/chatMemory'
import { fromN8n, notifyN8n, siteUrl } from '../lib/notify'
import { authUrl, clearState, exchange, makeState, oauthKeys, providersOn, readState, safeBack, STATE_COOKIE, stateCookie, type Provider } from '../lib/oauth'

type Any = Record<string, any>
const EMAIL = /^[^\s@<>"]{1,64}@[^\s@<>"]{1,190}\.[a-z]{2,24}$/i
const body = async (req: PayloadRequest): Promise<Any> => { try { return (await req.json?.()) || {} } catch { return {} } }
const me = (req: PayloadRequest) => (req.user && (req.user as Any).collection === 'members' ? (req.user as Any) : null)
const ids = (v: unknown) => (Array.isArray(v) ? v.map((x) => (x && typeof x === 'object' ? (x as Any).id : x)).filter((x) => Number.isInteger(x)) : [])
const noStore = { 'Cache-Control': 'no-store' }

/** What the site needs to know about the signed-in member (never the code hash or tokens). */
const publicMember = (m: Any) => ({
  id: m.id, email: m.email, name: m.name || '', emailFrequency: m.emailFrequency || 'weekly',
  phone: m.phone || '', followAreas: ids(m.followAreas), followDevs: ids(m.followDevs), notifSeenAt: m.notifSeenAt || null,
  favProperties: ids(m.favProperties), favProjects: ids(m.favProjects), savedSearches: (m.savedSearches || []).map((s: Any) => ({ id: s.id, label: s.label, query: s.query })),
})


/** After a good code (or Google / Apple): link this browser's earlier visits, score, welcome e-mail on the first sign-in. */
async function finishSignIn(req: PayloadRequest, m: Any, o: { vid?: unknown; consent?: boolean; name?: string }) {
  const email = String(m.email)
  const b = { visitor: o.vid, consent: o.consent }
  const vid = String(b.visitor || '').replace(/[^a-z0-9]/gi, '').slice(0, 32)
  const vids = [...(m.visitorIds || []).map((v: Any) => v.vid)]
  if (vid && !vids.includes(vid)) vids.push(vid)
  const first = !m.lastSeen
  const updated = await req.payload.update({
    collection: 'members', id: m.id, overrideAccess: true, depth: 0,
    data: { otpHash: null, otpExpires: null, otpTries: 0, lastSeen: new Date().toISOString(), visitorIds: vids.slice(-20).map((v) => ({ vid: v })), consentAt: m.consentAt || (b.consent ? new Date().toISOString() : null), unsubscribeToken: m.unsubscribeToken || newToken(), ...(o.name && !m.name ? { name: o.name } : {}) } as never,
  })
  // score from everything they looked at before signing up
  try {
    const interests = await computeInterests(req.payload, updated as never)
    await req.payload.update({ collection: 'members', id: m.id, data: { interests, score: interestScore(interests) } as never, overrideAccess: true })
  } catch (err) { req.payload.logger.error({ err, msg: 'interests failed' }) }
  if (first) await notifyN8n(req.payload, 'member.welcome', { email, lang: m.lang || 'ar', name: m.name || o.name || '', unsubscribe: siteUrl(`/api/members/unsubscribe?t=${(updated as Any).unsubscribeToken || ''}`) })
  return updated
}

const cookieOf = (req: PayloadRequest, name: string) => {
  for (const part of (req.headers.get('cookie') || '').split(';')) { const [k, ...v] = part.trim().split('='); if (k === name) return decodeURIComponent(v.join('=')) }
  return null
}
/** A small page that sets the cookies and goes back (a plain redirect after Apple's POST can drop the sign-in cookie). */
const goBack = (to: string, cookies: string[]) => {
  const href = to.replace(/[<>"']/g, '')
  const h = new Headers({ 'Content-Type': 'text/html; charset=utf-8', ...noStore })
  for (const c of cookies) h.append('Set-Cookie', c)
  return new Response(`<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${href}"><script>location.replace(${JSON.stringify(href)})</script>`, { status: 200, headers: h })
}

/** Google / Apple send the visitor back here with a one-time code: find or make the member by e-mail and sign in. */
async function oauthDone(req: PayloadRequest, p: Provider) {
  const st = readState(cookieOf(req, STATE_COOKIE))
  const back = st?.b || '/'
  const fail = goBack(`${back}${back.includes('?') ? '&' : '?'}signin=failed`, [clearState()])
  let params: URLSearchParams
  if (p === 'apple') { try { params = new URLSearchParams(await req.text?.() || '') } catch { return fail } }
  else params = new URL(req.url || '', 'http://x').searchParams
  const code = params.get('code') || ''
  if (!st || st.p !== p || !code || params.get('state') !== st.n) return fail
  if (!allow('oauth-done', clientIp(req), 20, 15 * 60 * 1000)) return fail
  const k = await oauthKeys(req.payload)
  const who = await exchange(p, k, code).catch(() => null)
  if (!who || !EMAIL.test(who.email)) return fail
  let name = who.name
  if (p === 'apple') { try { const u = JSON.parse(params.get('user') || '{}'); name = [u?.name?.firstName, u?.name?.lastName].filter(Boolean).join(' ').slice(0, 80) } catch {} }
  const found = await req.payload.find({ collection: 'members', where: { email: { equals: who.email } }, limit: 1, depth: 0, overrideAccess: true, showHiddenFields: true })
  let m = found.docs[0] as Any | undefined
  if (m?.blocked) return fail
  if (!m) m = (await req.payload.create({ collection: 'members', data: { email: who.email, lang: back.startsWith('/en') ? 'en' : 'ar', unsubscribeToken: newToken() } as never, overrideAccess: true })) as Any
  // the sign-in window says that continuing with Google / Apple accepts the privacy policy
  await finishSignIn(req, m, { vid: st.v, consent: true, name })
  return goBack(back, [clearState(), memberCookie(makeMemberToken(m.id))])
}

/**
 * المسجلين: buyers who made an account on the site (e-mail + 6-digit code, no password).
 * Their visits before signing up are linked to them, their ❤️ and saved searches drive the e-mails n8n sends.
 */
export const Members: CollectionConfig = {
  slug: 'members',
  labels: { singular: { ar: 'عميل مسجّل', en: 'Member' }, plural: { ar: 'المسجلين', en: 'Members' } },
  auth: { disableLocalStrategy: true, strategies: [memberStrategy] },
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['email', 'name', 'score', 'lastSeen', 'emailFrequency', 'createdAt'],
    listSearchableFields: ['email', 'name'],
    group: { ar: 'العملاء', en: 'Clients' },
    hidden: hiddenUnless('clients'),
    components: { beforeList: ['/components/admin/ClientsTabs#ClientsTabs'] },
  },
  access: {
    create: () => false, // only through the sign-in code
    read: ({ req }) => (isStaff(req.user) ? canSection('clients')({ req } as never) : me(req) ? { id: { equals: me(req)!.id } } : false),
    update: canSection('clients'),
    delete: adminOnly,
  },
  timestamps: true,
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true, label: { ar: 'الإيميل', en: 'Email' }, admin: { readOnly: true } },
    { name: 'name', type: 'text', label: { ar: 'الاسم', en: 'Name' } },
    { name: 'phone', type: 'text', label: { ar: 'الموبايل (لو اداهولنا)', en: 'Phone (if given)' } },
    {
      type: 'row',
      fields: [
        { name: 'score', type: 'number', defaultValue: 0, index: true, label: { ar: 'نقط الاهتمام', en: 'Interest score' }, admin: { readOnly: true } },
        { name: 'lastSeen', type: 'date', index: true, label: { ar: 'آخر دخول', en: 'Last seen' }, admin: { readOnly: true, date: { displayFormat: 'd MMM yyyy, HH:mm' } } },
      ],
    },
    { name: 'interestsView', type: 'ui', admin: { components: { Field: '/components/admin/MemberInterests#MemberInterests' } } },
    { name: 'chatView', type: 'ui', admin: { components: { Field: '/components/admin/MemberChat#MemberChat' } } },
    { name: 'favProperties', type: 'relationship', relationTo: 'properties', hasMany: true, label: { ar: 'وحدات عمل لها ❤️', en: 'Favourite units' } },
    { name: 'favProjects', type: 'relationship', relationTo: 'projects', hasMany: true, label: { ar: 'مشاريع عمل لها ❤️', en: 'Favourite projects' } },
    { name: 'followAreas', type: 'relationship', relationTo: 'areas', hasMany: true, label: { ar: 'مناطق بيتابعها', en: 'Followed areas' } },
    { name: 'followDevs', type: 'relationship', relationTo: 'developers', hasMany: true, label: { ar: 'مطوّرين بيتابعهم', en: 'Followed developers' } },
    { name: 'notifSeenAt', type: 'date', admin: { hidden: true } },
    {
      name: 'savedSearches', type: 'array', label: { ar: 'عمليات بحث محفوظة', en: 'Saved searches' },
      fields: [
        { type: 'row', fields: [{ name: 'label', type: 'text', label: { ar: 'الاسم', en: 'Label' } }, { name: 'query', type: 'text', label: { ar: 'الفلاتر', en: 'Filters' } }] },
        { name: 'lastSentAt', type: 'date', admin: { readOnly: true } },
      ],
    },
    {
      name: 'emailFrequency', type: 'select', defaultValue: 'weekly', label: { ar: 'الإيميلات', en: 'E-mails' },
      options: [
        { label: { ar: 'أول بأول', en: 'Instant' }, value: 'instant' },
        { label: { ar: 'مرة في الأسبوع', en: 'Weekly' }, value: 'weekly' },
        { label: { ar: 'مرة في الشهر', en: 'Monthly' }, value: 'monthly' },
        { label: { ar: 'متوقفة', en: 'Off' }, value: 'off' },
      ],
    },
    { name: 'lang', type: 'select', defaultValue: 'ar', options: [{ label: 'العربية', value: 'ar' }, { label: 'English', value: 'en' }], label: { ar: 'اللغة', en: 'Language' } },
    { name: 'lastDigestAt', type: 'date', admin: { readOnly: true }, label: { ar: 'آخر إيميل اتبعت', en: 'Last e-mail sent' } },
    { name: 'lead', type: 'relationship', relationTo: 'leads', label: { ar: 'الليد المرتبط', en: 'Linked lead' }, admin: { position: 'sidebar' } },
    { name: 'blocked', type: 'checkbox', label: { ar: 'موقوف', en: 'Blocked' }, admin: { position: 'sidebar' } },
    // hidden internals
    { name: 'interests', type: 'json', admin: { hidden: true } },
    { name: 'chatLog', type: 'json', admin: { hidden: true } }, // the last lines of their site chat
    { name: 'chatMemory', type: 'textarea', admin: { hidden: true } }, // what the chat remembers about them
    { name: 'chatAt', type: 'date', admin: { hidden: true } },
    { name: 'visitorIds', type: 'array', admin: { hidden: true }, fields: [{ name: 'vid', type: 'text' }] },
    { name: 'otpHash', type: 'text', admin: { hidden: true }, access: { read: () => false } },
    { name: 'otpExpires', type: 'date', admin: { hidden: true }, access: { read: () => false } },
    { name: 'otpTries', type: 'number', admin: { hidden: true }, access: { read: () => false } },
    { name: 'unsubscribeToken', type: 'text', index: true, admin: { hidden: true }, access: { read: () => false } },
    { name: 'consentAt', type: 'date', admin: { readOnly: true, position: 'sidebar' }, label: { ar: 'وافق على الخصوصية', en: 'Privacy consent' } },
  ],
  endpoints: [
    {
      // POST /api/members/otp { email, lang } → sends a 6-digit code (valid 10 minutes)
      path: '/otp',
      method: 'post',
      handler: async (req) => {
        const b = await body(req)
        const email = String(b.email || '').trim().toLowerCase()
        if (!EMAIL.test(email)) return Response.json({ error: 'email' }, { status: 400 })
        if (!allow('otp-ip', clientIp(req), 8, 15 * 60 * 1000) || !allow(`otp:${email}`, 'x', 4, 15 * 60 * 1000)) return tooMany()
        const code = newCode()
        const found = await req.payload.find({ collection: 'members', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true, showHiddenFields: true })
        const data = { otpHash: hashCode(email, code), otpExpires: new Date(Date.now() + 10 * 60 * 1000).toISOString(), otpTries: 0 }
        const lang = b.lang === 'en' ? 'en' : 'ar'
        if (found.docs[0]) {
          if ((found.docs[0] as Any).blocked) return Response.json({ ok: true })
          await req.payload.update({ collection: 'members', id: found.docs[0].id, data: data as never, overrideAccess: true })
        } else {
          await req.payload.create({ collection: 'members', data: { email, lang, unsubscribeToken: newToken(), ...data } as never, overrideAccess: true })
        }
        // never say «sent» when it was not
        if (!(await notifyN8n(req.payload, 'member.otp', { email, code, lang, minutes: 10 }))) return Response.json({ error: 'mail' }, { status: 502, headers: noStore })
        return Response.json({ ok: true }, { headers: noStore })
      },
    },
    {
      // POST /api/members/verify { email, code, visitor, consent } → signs in (cookie), links earlier visits
      path: '/verify',
      method: 'post',
      handler: async (req) => {
        if (!allow('verify', clientIp(req), 20, 15 * 60 * 1000)) return tooMany()
        const b = await body(req)
        const email = String(b.email || '').trim().toLowerCase()
        const code = String(b.code || '').replace(/\D/g, '')
        const r = await req.payload.find({ collection: 'members', where: { email: { equals: email } }, limit: 1, depth: 0, overrideAccess: true, showHiddenFields: true })
        const m = r.docs[0] as Any | undefined
        if (!m || m.blocked || !m.otpHash || !m.otpExpires) return Response.json({ error: 'code' }, { status: 400 })
        if (new Date(m.otpExpires).getTime() < Date.now() || (m.otpTries || 0) >= 5) return Response.json({ error: 'expired' }, { status: 400 })
        if (hashCode(email, code) !== m.otpHash) {
          await req.payload.update({ collection: 'members', id: m.id, data: { otpTries: (m.otpTries || 0) + 1 } as never, overrideAccess: true })
          return Response.json({ error: 'code' }, { status: 400 })
        }
        const updated = await finishSignIn(req, m, { vid: b.visitor, consent: Boolean(b.consent) })
        return Response.json({ ok: true, member: publicMember(updated) }, { headers: { ...noStore, 'Set-Cookie': memberCookie(makeMemberToken(m.id)) } })
      },
    },
    {
      // GET /api/members/providers → which quick sign-in buttons to show (Google / Apple), from the keys in the admin
      path: '/providers',
      method: 'get',
      handler: async (req) => Response.json(providersOn(await oauthKeys(req.payload)), { headers: { 'Cache-Control': 'public, max-age=120' } }),
    },
    {
      // GET /api/members/oauth-start?p=google|apple&back=/path&vid=…&lang=ar → off to Google / Apple
      path: '/oauth-start',
      method: 'get',
      handler: async (req) => {
        const u = new URL(req.url || '', 'http://x')
        const p = u.searchParams.get('p') === 'apple' ? 'apple' : 'google'
        const back = safeBack(u.searchParams.get('back'))
        if (!allow('oauth', clientIp(req), 20, 15 * 60 * 1000)) return tooMany()
        const k = await oauthKeys(req.payload)
        if (!providersOn(k)[p]) return new Response(null, { status: 302, headers: { Location: back } })
        const st = makeState(p, back, String(u.searchParams.get('vid') || ''))
        const lang = u.searchParams.get('lang') === 'en' ? 'en' : 'ar'
        return new Response(null, { status: 302, headers: { ...noStore, Location: authUrl(p, k, st.nonce, lang), 'Set-Cookie': stateCookie(st.cookie) } })
      },
    },
    { path: '/oauth/google', method: 'get', handler: (req) => oauthDone(req, 'google') },
    { path: '/oauth/apple', method: 'post', handler: (req) => oauthDone(req, 'apple') },
    {
      path: '/logout',
      method: 'post',
      handler: async () => Response.json({ ok: true }, { headers: { ...noStore, 'Set-Cookie': clearMemberCookie() } }),
    },
    {
      // GET /api/members/session → the signed-in member or null (the site calls this, so it isn't /me of Payload)
      path: '/session',
      method: 'get',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ member: null }, { headers: noStore })
        if (!m.lastSeen || Date.now() - new Date(m.lastSeen).getTime() > 3600e3) {
          await req.payload.update({ collection: 'members', id: m.id, data: { lastSeen: new Date().toISOString() } as never, overrideAccess: true })
        }
        return Response.json({ member: publicMember(m) }, { headers: noStore })
      },
    },
    {
      // GET /api/members/for-you?lang= → home page for a signed-in member: new units in their areas + price drops on favourites
      path: '/for-you',
      method: 'get',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ newUnits: [], drops: [] }, { headers: noStore })
        const lang = req.searchParams.get('lang') === 'en' ? 'en' : 'ar'
        const card = (d: Any, kind: 'property' | 'project') => ({ kind, slug: d.slug, title: d.title, img: d.heroImage?.sizes?.card?.url || d.heroImage?.url || '', price: kind === 'project' ? d.startingPrice : d.price })
        const areas = ((m.interests as Interests | undefined)?.areas || []).map((a) => a.id)
        const seen = new Set<number>(ids(m.favProperties))
        const newUnits = areas.length
          ? (await req.payload.find({ collection: 'properties', where: { and: [{ area: { in: areas } }, { availability: { equals: 'available' } }] }, sort: '-createdAt', limit: 8, depth: 1, locale: lang, overrideAccess: false })).docs.filter((d) => !seen.has(d.id)).slice(0, 6).map((d) => card(d, 'property'))
          : []
        const since = new Date(Date.now() - 30 * 864e5).toISOString()
        const or: Any[] = []
        if (ids(m.favProperties).length) or.push({ and: [{ kind: { equals: 'property' } }, { refId: { in: ids(m.favProperties) } }] })
        if (ids(m.favProjects).length) or.push({ and: [{ kind: { equals: 'project' } }, { refId: { in: ids(m.favProjects) } }] })
        const hist = or.length ? (await req.payload.find({ collection: 'price-history', where: { and: [{ date: { greater_than: since } }, { or }] }, sort: '-date', limit: 30, depth: 0, overrideAccess: true })).docs.filter((h: Any) => h.previous && h.price < h.previous) : []
        const drops: Any[] = []
        for (const h of hist as Any[]) {
          if (drops.some((d) => d.ref === `${h.kind}:${h.refId}`)) continue
          const d = await req.payload.findByID({ collection: h.kind === 'project' ? 'projects' : 'properties', id: h.refId, depth: 1, locale: lang, overrideAccess: false, disableErrors: true })
          if (d) drops.push({ ...card(d, h.kind), before: h.previous, ref: `${h.kind}:${h.refId}` })
        }
        return Response.json({ newUnits, drops: drops.slice(0, 6) }, { headers: noStore })
      },
    },
    {
      // GET /api/members/dashboard?lang= → everything "حسابي" shows (liked + followed items with live figures, updates)
      path: '/dashboard',
      method: 'get',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ error: 'login' }, { status: 401, headers: noStore })
        const lang = req.searchParams.get('lang') === 'en' ? 'en' : 'ar'
        return Response.json(await memberDashboard(req.payload, m, lang), { headers: noStore })
      },
    },
    {
      // GET /api/members/updates?lang= → the bell: what changed in liked / followed items + "complete your details"
      path: '/updates',
      method: 'get',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ updates: [], missing: [], seenAt: null }, { headers: noStore })
        const lang = req.searchParams.get('lang') === 'en' ? 'en' : 'ar'
        return Response.json({ updates: await memberUpdates(req.payload, m, lang), missing: missingFields(m), seenAt: m.notifSeenAt || null }, { headers: noStore })
      },
    },
    {
      // POST /api/members/updates-seen → the bell was opened
      path: '/updates-seen',
      method: 'post',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ error: 'login' }, { status: 401 })
        await req.payload.update({ collection: 'members', id: m.id, data: { notifSeenAt: new Date().toISOString() } as never, overrideAccess: true, depth: 0 })
        return Response.json({ ok: true }, { headers: noStore })
      },
    },
    {
      // POST /api/members/follow { kind: 'area' | 'developer', id, on }
      path: '/follow',
      method: 'post',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ error: 'login' }, { status: 401 })
        const b = await body(req)
        const id = Number(b.id)
        const key = b.kind === 'developer' ? 'followDevs' : 'followAreas'
        if (!Number.isInteger(id) || id <= 0) return Response.json({ error: 'bad id' }, { status: 400 })
        const list = ids(m[key]).filter((x) => x !== id)
        if (b.on) list.push(id)
        const updated = await req.payload.update({ collection: 'members', id: m.id, data: { [key]: list.slice(-100) } as never, overrideAccess: true, depth: 0 })
        return Response.json({ ok: true, member: publicMember(updated) }, { headers: noStore })
      },
    },
    {
      // POST /api/members/fav { kind: 'property' | 'project', id, on }
      path: '/fav',
      method: 'post',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ error: 'login' }, { status: 401 })
        const b = await body(req)
        const id = Number(b.id)
        const key = b.kind === 'project' ? 'favProjects' : 'favProperties'
        if (!Number.isInteger(id) || id <= 0) return Response.json({ error: 'bad id' }, { status: 400 })
        const list = ids(m[key]).filter((x) => x !== id)
        if (b.on) list.push(id)
        const updated = await req.payload.update({ collection: 'members', id: m.id, data: { [key]: list.slice(-200) } as never, overrideAccess: true, depth: 0 })
        try {
          const interests = await computeInterests(req.payload, updated as never)
          await req.payload.update({ collection: 'members', id: m.id, data: { interests, score: interestScore(interests) } as never, overrideAccess: true })
        } catch {}
        return Response.json({ ok: true, member: publicMember(updated) }, { headers: noStore })
      },
    },
    {
      // POST /api/members/chat { lang } → the member's saved chat, on any device
      //   { add: [lines], memory } → first joins what they wrote in this browser before signing in; { clear: true } → forgets everything
      path: '/chat',
      method: 'post',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ error: 'login' }, { status: 401, headers: noStore })
        if (!allow('chat-log', String(m.id), 60, 10 * 60e3)) return tooMany()
        const b = await body(req)
        if (b.clear === true) {
          await forgetChat(req.payload, m.id)
          return Response.json({ log: [], memory: '' }, { headers: noStore })
        }
        let log = (Array.isArray(m.chatLog) ? m.chatLog : []) as LogLine[]
        let memory = String(m.chatMemory || '')
        const add = cleanLog(b.add)
        if (add.length) {
          await addToLog(req.payload, m.id, add)
          log = [...log, ...add]
          const note = cleanMemory(b.memory)
          if (note && !memory.includes(note)) {
            memory = cleanMemory([note, memory].filter(Boolean).join(' · '))
            await saveMemory(req.payload, m.id, memory)
          }
        }
        return Response.json({ log: await showLog(req.payload, log.slice(-60), b.lang === 'en' ? 'en' : 'ar'), memory }, { headers: noStore })
      },
    },
    {
      // POST /api/members/prefs { name, emailFrequency, lang, saveSearch: { label, query }, removeSearch: id }
      path: '/prefs',
      method: 'post',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ error: 'login' }, { status: 401 })
        const b = await body(req)
        const data: Any = {}
        if (typeof b.name === 'string') data.name = b.name.slice(0, 80)
        if (typeof b.phone === 'string') data.phone = b.phone.replace(/[^\d+ ]/g, '').slice(0, 20)
        if (['instant', 'weekly', 'monthly', 'off'].includes(b.emailFrequency)) data.emailFrequency = b.emailFrequency
        if (b.lang === 'ar' || b.lang === 'en') data.lang = b.lang
        let searches = (m.savedSearches || []).map((s: Any) => ({ id: s.id, label: s.label, query: s.query, lastSentAt: s.lastSentAt }))
        if (b.saveSearch && typeof b.saveSearch.query === 'string') {
          const query = b.saveSearch.query.replace(/^\?/, '').slice(0, 300)
          if (!searches.some((s: Any) => s.query === query)) searches.push({ label: String(b.saveSearch.label || '').slice(0, 120), query, lastSentAt: new Date().toISOString() })
          searches = searches.slice(-10)
        }
        if (b.removeSearch) searches = searches.filter((s: Any) => s.id !== b.removeSearch)
        data.savedSearches = searches
        const updated = await req.payload.update({ collection: 'members', id: m.id, data: data as never, overrideAccess: true, depth: 0 })
        return Response.json({ ok: true, member: publicMember(updated) }, { headers: noStore })
      },
    },
    {
      // POST /api/members/delete → the member deletes their account and data (PDPL)
      path: '/delete',
      method: 'post',
      handler: async (req) => {
        const m = me(req)
        if (!m) return Response.json({ error: 'login' }, { status: 401 })
        await req.payload.delete({ collection: 'members', id: m.id, overrideAccess: true })
        return Response.json({ ok: true }, { headers: { ...noStore, 'Set-Cookie': clearMemberCookie() } })
      },
    },
    {
      // GET /api/members/unsubscribe?t=token → stops e-mails with one click (link in every e-mail)
      path: '/unsubscribe',
      method: 'get',
      handler: async (req) => {
        const t = String(req.searchParams.get('t') || '')
        if (t.length > 10) {
          const r = await req.payload.find({ collection: 'members', where: { unsubscribeToken: { equals: t } }, limit: 1, depth: 0, overrideAccess: true })
          if (r.docs[0]) await req.payload.update({ collection: 'members', id: r.docs[0].id, data: { emailFrequency: 'off' } as never, overrideAccess: true })
        }
        return Response.redirect(siteUrl('/account?unsubscribed=1') || '/account?unsubscribed=1', 303)
      },
    },
    {
      // GET /api/members/digest  (n8n, with the secret) → who gets an e-mail now and what to put in it
      path: '/digest',
      method: 'get',
      handler: async (req) => {
        if (!fromN8n(req.headers)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const { buildDigests } = await import('../lib/digest')
        return Response.json(await buildDigests(req.payload), { headers: noStore })
      },
    },
    {
      // POST /api/members/digest-sent { ids: [] } (n8n) → remember when each member got their e-mail
      path: '/digest-sent',
      method: 'post',
      handler: async (req) => {
        if (!fromN8n(req.headers)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const b = await body(req)
        const list = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter((n: number) => Number.isInteger(n) && n > 0).slice(0, 1000)
        const now = new Date().toISOString()
        for (const id of list) {
          const m = (await req.payload.findByID({ collection: 'members', id, depth: 0, overrideAccess: true, disableErrors: true })) as Any
          if (!m) continue
          const savedSearches = (m.savedSearches || []).map((s: Any) => ({ id: s.id, label: s.label, query: s.query, lastSentAt: now }))
          await req.payload.update({ collection: 'members', id, data: { lastDigestAt: now, savedSearches } as never, overrideAccess: true })
        }
        return Response.json({ ok: true, count: list.length })
      },
    },
    {
      // POST /api/members/refresh (n8n, nightly) → recompute everyone's interest score
      path: '/refresh',
      method: 'post',
      handler: async (req) => {
        if (!fromN8n(req.headers) && !(isStaff(req.user) && (req.user as Any).role === 'admin')) return Response.json({ error: 'forbidden' }, { status: 403 })
        const all = await req.payload.find({ collection: 'members', limit: 5000, depth: 0, pagination: false, overrideAccess: true, where: { blocked: { not_equals: true } } })
        let n = 0
        for (const m of all.docs) {
          const interests: Interests = await computeInterests(req.payload, m as never)
          await req.payload.update({ collection: 'members', id: m.id, data: { interests, score: interestScore(interests) } as never, overrideAccess: true })
          n++
        }
        return Response.json({ ok: true, count: n })
      },
    },
  ],
}
