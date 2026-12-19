import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import { has, isAdmin, isDashUser, isDev } from '../access'
import { fromN8n, notifyN8n, siteUrl } from '../lib/notify'

type Doc = Record<string, any>
type U = { id?: number; role?: string | null; permissions?: string[] | null; name?: string; email?: string } | null

/**
 * Internal chat (Ahmed, 2026-12-19): one conversation per person (each developer account,
 * each employee) with our team. Developers only ever talk to the team, never to each other.
 * Team side = the managers, plus staff with the projects section for developer conversations.
 */
const idOf = (v: unknown) => Number(v && typeof v === 'object' ? (v as Doc).id : v)
const me = (req: PayloadRequest) => req.user as U

/** Can this user read / write the conversation that belongs to `owner`? Returns the side they're on. */
function sideIn(u: U, owner: Doc | null): 'owner' | 'team' | null {
  if (!u || !owner || !isDashUser(u)) return null
  if (Number(owner.id) === Number(u.id)) return owner.role === 'admin' ? null : 'owner'
  if (owner.role === 'admin') return null
  if (isAdmin(u)) return 'team'
  if (owner.role === 'developer' && !isDev(u) && has(u, 'projects')) return 'team'
  return null
}

async function ownerOf(req: PayloadRequest, id: number) {
  if (!id) return null
  return (await req.payload.findByID({ collection: 'users', id, depth: 1, overrideAccess: true, req, disableErrors: true })) as Doc | null
}

const unreadWhere = (owner: number, side: 'owner' | 'team'): Where =>
  side === 'team'
    ? { and: [{ thread: { equals: owner } }, { from: { equals: owner } }, { seenByTeam: { equals: false } }] }
    : { and: [{ thread: { equals: owner } }, { from: { not_equals: owner } }, { seenByOwner: { equals: false } }] }

/** Conversations this user can open: their own (with the team) + the ones they answer for the team. */
async function visibleOwners(req: PayloadRequest): Promise<Doc[]> {
  const u = me(req)
  if (!u || !isDashUser(u)) return []
  const out: Doc[] = []
  if (!isAdmin(u)) out.push((await ownerOf(req, Number(u.id)))!)
  if (isAdmin(u) || (!isDev(u) && has(u, 'projects'))) {
    const where: Where = isAdmin(u) ? { role: { not_equals: 'admin' } } : { role: { equals: 'developer' } }
    const all = await req.payload.find({ collection: 'users', where, depth: 1, limit: 500, pagination: false, overrideAccess: true, req })
    for (const x of all.docs as Doc[]) if (Number(x.id) !== Number(u.id)) out.push(x)
  }
  return out.filter(Boolean)
}

const fileOut = (f: Doc) => ({ id: f.id, url: f.url, name: f.filename, mime: f.mimeType, thumb: f.sizes?.thumb?.url || null })

export const Messages: CollectionConfig = {
  slug: 'messages',
  labels: { singular: { ar: 'رسالة', en: 'Message' }, plural: { ar: 'المحادثات', en: 'Chats' } },
  admin: { hidden: true },
  access: {
    // everything goes through the endpoints below (they check who is on which side)
    read: ({ req }) => (isAdmin(me(req)) ? true : isDashUser(req.user) ? ({ thread: { equals: me(req)?.id } } as Where) : false),
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'thread', type: 'relationship', relationTo: 'users', required: true, index: true },
    { name: 'from', type: 'relationship', relationTo: 'users' },
    { name: 'body', type: 'textarea' },
    { name: 'files', type: 'upload', relationTo: 'media', hasMany: true },
    { name: 'request', type: 'relationship', relationTo: 'dev-requests' },
    { name: 'seenByTeam', type: 'checkbox', defaultValue: false, index: true },
    { name: 'seenByOwner', type: 'checkbox', defaultValue: false, index: true },
    { name: 'alerted', type: 'checkbox', defaultValue: false },
  ],
  endpoints: [
    {
      // list of conversations with the last line and the unread count
      path: '/threads',
      method: 'get',
      handler: async (req) => {
        const u = me(req)
        const owners = await visibleOwners(req)
        const rows = await Promise.all(
          owners.map(async (o) => {
            const side = sideIn(u, o)!
            const [last, unread] = await Promise.all([
              req.payload.find({ collection: 'messages', where: { thread: { equals: o.id } }, sort: '-createdAt', limit: 1, depth: 0, overrideAccess: true, req }),
              req.payload.count({ collection: 'messages', where: unreadWhere(Number(o.id), side), overrideAccess: true, req }),
            ])
            const l = last.docs[0] as Doc | undefined
            const own = side === 'owner'
            return {
              id: o.id,
              own,
              name: own ? null : o.name,
              role: o.role,
              company: o.developer && typeof o.developer === 'object' ? o.developer.name : null,
              last: l ? { body: l.body || (l.files?.length ? '📎' : ''), at: l.createdAt, mine: idOf(l.from) === Number(u?.id) } : null,
              unread: unread.totalDocs,
            }
          }),
        )
        rows.sort((a, b) => (a.own !== b.own ? (a.own ? -1 : 1) : (b.last?.at || '').localeCompare(a.last?.at || '')))
        return Response.json({ threads: rows })
      },
    },
    {
      path: '/thread/:owner',
      method: 'get',
      handler: async (req) => {
        const owner = await ownerOf(req, Number(req.routeParams?.owner))
        const side = sideIn(me(req), owner)
        if (!side) return Response.json({ error: 'forbidden' }, { status: 403 })
        const res = await req.payload.find({ collection: 'messages', where: { thread: { equals: owner!.id } }, sort: '-createdAt', limit: 200, depth: 2, overrideAccess: true, req })
        // opening the conversation = read
        await req.payload.update({ collection: 'messages', where: unreadWhere(Number(owner!.id), side), data: side === 'team' ? { seenByTeam: true } : { seenByOwner: true }, overrideAccess: true, req })
        const msgs = (res.docs as Doc[]).reverse().map((m) => ({
          id: m.id,
          body: m.body || '',
          at: m.createdAt,
          mine: idOf(m.from) === Number(me(req)?.id),
          fromName: m.from && typeof m.from === 'object' ? m.from.name : '',
          files: (m.files || []).filter((f: unknown) => f && typeof f === 'object').map(fileOut),
          request: m.request && typeof m.request === 'object' ? { id: m.request.id, title: m.request.title, status: m.request.status } : null,
          seen: side === 'team' ? m.seenByOwner : m.seenByTeam,
        }))
        return Response.json({ owner: { id: owner!.id, name: owner!.name, role: owner!.role, company: owner!.developer?.name || null }, side, messages: msgs })
      },
    },
    {
      path: '/thread/:owner',
      method: 'post',
      handler: async (req) => {
        const owner = await ownerOf(req, Number(req.routeParams?.owner))
        const side = sideIn(me(req), owner)
        if (!side) return Response.json({ error: 'forbidden' }, { status: 403 })
        const b = (await req.json?.().catch(() => ({}))) as { body?: string; files?: number[]; request?: number }
        const body = String(b.body || '').trim().slice(0, 4000)
        const files = (Array.isArray(b.files) ? b.files : []).map(Number).filter(Boolean).slice(0, 10)
        if (!body && !files.length) return Response.json({ error: 'empty' }, { status: 400 })
        const doc = await req.payload.create({
          collection: 'messages',
          overrideAccess: true,
          req,
          data: { thread: owner!.id, from: me(req)!.id, body, files, request: b.request || null, seenByTeam: side === 'team', seenByOwner: side === 'owner' } as any,
        })
        return Response.json({ id: doc.id })
      },
    },
    {
      // the sidebar badge
      path: '/unread',
      method: 'get',
      handler: async (req) => {
        const u = me(req)
        if (!u || !isDashUser(u)) return Response.json({ count: 0 })
        const owners = await visibleOwners(req)
        const counts = await Promise.all(owners.map((o) => req.payload.count({ collection: 'messages', where: unreadWhere(Number(o.id), sideIn(u, o)!), overrideAccess: true, req })))
        return Response.json({ count: counts.reduce((s, c) => s + c.totalDocs, 0) })
      },
    },
    {
      // n8n, every ~30 min: messages nobody read for a few hours → one e-mail per person
      path: '/unread-alerts',
      method: 'post',
      handler: async (req) => {
        if (!fromN8n(req.headers) && !isAdmin(me(req))) return Response.json({ error: 'forbidden' }, { status: 403 })
        const hours = Math.max(1, Number(process.env.CHAT_ALERT_HOURS || 3))
        const old = new Date(Date.now() - hours * 3600e3).toISOString()
        const res = await req.payload.find({
          collection: 'messages',
          where: { and: [{ alerted: { equals: false } }, { createdAt: { less_than: old } }, { or: [{ seenByTeam: { equals: false } }, { seenByOwner: { equals: false } }] }] },
          depth: 1,
          limit: 500,
          pagination: false,
          overrideAccess: true,
          req,
        })
        const team = await req.payload.find({ collection: 'users', where: { role: { equals: 'admin' } }, depth: 0, limit: 50, pagination: false, overrideAccess: true, req })
        const teamTo = (team.docs as Doc[]).filter((x) => x.email && x.active !== false).map((x) => ({ email: x.email, name: x.name || '' }))
        const byTo = new Map<string, { to: { email: string; name: string }[]; count: number; from: Set<string> }>()
        const add = (to: { email: string; name: string }[], from: string) => {
          for (const t of to) {
            const e = byTo.get(t.email) || { to: [t], count: 0, from: new Set<string>() }
            e.count++
            e.from.add(from)
            byTo.set(t.email, e)
          }
        }
        for (const m of res.docs as Doc[]) {
          const owner = m.thread as Doc
          if (!owner || typeof owner !== 'object') continue
          const fromOwner = idOf(m.from) === Number(owner.id)
          if (fromOwner && !m.seenByTeam) add(teamTo, owner.name || '')
          if (!fromOwner && !m.seenByOwner && owner.email && owner.active !== false) add([{ email: owner.email, name: owner.name || '' }], 'الإدارة')
        }
        if (res.docs.length) await req.payload.update({ collection: 'messages', where: { id: { in: (res.docs as Doc[]).map((m) => m.id) } }, data: { alerted: true }, overrideAccess: true, req })
        const alerts = [...byTo.values()].map((a) => ({ to: a.to, count: a.count, from: [...a.from], url: siteUrl('/admin/chats') }))
        for (const a of alerts) await notifyN8n(req.payload, 'team.chat.unread', a)
        return Response.json({ sent: alerts.length })
      },
    },
  ],
}
