import type { CollectionConfig, PayloadRequest, Where } from 'payload'
import { devOf, has, isDev } from '../access'
import { approveRequest, kindCollection, postToThread, recordDevRequest, type ReqKind } from '../lib/devRequests'
import { notifyN8n, siteUrl } from '../lib/notify'

type Doc = Record<string, any>
type U = { id?: number; role?: string | null; permissions?: string[] | null } | null

/** Who approves developer requests: the manager and staff with the projects section. */
export const canReview = (u: unknown) => has(u as U, 'projects')

const SKIP = new Set(['id', 'createdAt', 'updatedAt', '_status', 'aiFilled', 'aiReviewed', 'lat', 'lng', 'likes', 'slug', 'meta', 'sortOrder', 'featured', 'rating', 'devDelete', 'aiNotice', 'developer', 'seoAuto'])

const label = (l: unknown, k: string) => (typeof l === 'string' ? l : l && typeof l === 'object' ? (l as Doc).ar || (l as Doc).en || k : k)

/** Plain readable text of any field value (relations by name, rich text as text, lists joined). */
function show(v: unknown): string {
  if (v == null || v === '') return ''
  if (typeof v === 'string' || typeof v === 'number') return String(v)
  if (typeof v === 'boolean') return v ? '✓' : '✗'
  if (Array.isArray(v)) return v.map(show).filter(Boolean).join('، ')
  if (typeof v === 'object') {
    const o = v as Doc
    if (o.root) return richText(o.root).trim()
    if (o.title || o.name || o.filename) return String(o.title || o.name || o.filename)
    return Object.entries(o)
      .filter(([k]) => k !== 'id' && k !== 'blockType')
      .map(([k, x]) => (show(x) ? `${k}: ${show(x)}` : ''))
      .filter(Boolean)
      .join(' · ')
  }
  return ''
}
const richText = (n: Doc): string => (n.text ? n.text : Array.isArray(n.children) ? n.children.map(richText).join(n.type === 'root' ? '\n' : ' ') : '')

function fieldLabels(req: PayloadRequest, slug: string) {
  const out: Record<string, string> = {}
  const walk = (fields: Doc[]) => {
    for (const f of fields || []) {
      if (f.name) out[f.name] = label(f.label, f.name)
      if (f.fields && !f.name) walk(f.fields)
      if (f.tabs) for (const t of f.tabs) (t.name ? (out[t.name] = label(t.label, t.name)) : walk(t.fields))
    }
  }
  walk(req.payload.collections[slug as 'projects'].config.fields as Doc[])
  return out
}

/** Before / after, field by field, of what the developer is asking for. */
async function diff(req: PayloadRequest, r: Doc) {
  const slug = kindCollection[r.kind as ReqKind]
  const locale = r.locale || 'ar'
  const labels = fieldLabels(req, slug)
  const current = await req.payload.findByID({ collection: slug, id: r.targetId, depth: 1, locale, overrideAccess: true, req, disableErrors: true })
  if (!current) return { gone: true, rows: [] }
  let before: Doc = r.action === 'create' ? {} : (current as Doc)
  let after: Doc = r.action === 'delete' ? {} : (current as Doc)
  if (r.kind === 'developer') {
    after = { ...(current as Doc) }
    for (const [k, v] of Object.entries(r.changes || {})) {
      if (k === 'logo' && v) after.logo = await req.payload.findByID({ collection: 'media', id: v as number, depth: 0, overrideAccess: true, req, disableErrors: true })
      else after[k] = v
    }
  } else if (r.action !== 'delete') {
    after = (await req.payload.findByID({ collection: slug, id: r.targetId, depth: 1, locale, draft: true, overrideAccess: true, req })) as Doc
    // never published yet: nothing live to compare with
    if ((current as Doc)._status !== 'published' && r.action === 'create') before = {}
  }
  // SEO texts the site wrote by itself are not the developer's request; only typed ones are shown
  const typed = (d: Doc): Doc => (d.seo ? { ...d, seo: Object.fromEntries(Object.entries(d.seo as Doc).filter(([k, v]) => v !== d.seoAuto?.[k])) } : d)
  before = typed(before)
  after = typed(after)
  const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((k) => !SKIP.has(k))
  const rows = keys
    .map((k) => ({ field: labels[k] || k, before: show(before[k]), after: show(after[k]) }))
    .filter((x) => x.before !== x.after)
  return { gone: false, rows, publicUrl: (current as Doc).slug && r.kind !== 'developer' ? `/${slug}/${(current as Doc).slug}` : null }
}

export const DevRequests: CollectionConfig = {
  slug: 'dev-requests',
  labels: { singular: { ar: 'طلب مطوّر', en: 'Developer request' }, plural: { ar: 'طلبات المطورين', en: 'Developer requests' } },
  admin: { hidden: true, useAsTitle: 'title' },
  access: {
    read: ({ req }) => {
      if (canReview(req.user)) return true
      const d = devOf(req.user)
      return d ? ({ developer: { equals: d } } as Where) : false
    },
    // only through the hooks and the endpoints below
    create: () => false,
    update: () => false,
    delete: () => false,
  },
  fields: [
    { name: 'kind', type: 'select', required: true, options: [{ label: { ar: 'مشروع', en: 'Project' }, value: 'project' }, { label: { ar: 'وحدة', en: 'Unit' }, value: 'property' }, { label: { ar: 'بيانات الشركة', en: 'Company profile' }, value: 'developer' }] },
    { name: 'action', type: 'select', required: true, options: [{ label: { ar: 'إضافة', en: 'Add' }, value: 'create' }, { label: { ar: 'تعديل', en: 'Edit' }, value: 'update' }, { label: { ar: 'حذف', en: 'Delete' }, value: 'delete' }] },
    { name: 'targetId', type: 'number', required: true, index: true },
    { name: 'title', type: 'text' },
    { name: 'developer', type: 'relationship', relationTo: 'developers', index: true },
    { name: 'requestedBy', type: 'relationship', relationTo: 'users' },
    { name: 'changes', type: 'json' },
    { name: 'locale', type: 'text' },
    { name: 'status', type: 'select', defaultValue: 'pending', index: true, options: [{ label: { ar: 'مستني', en: 'Pending' }, value: 'pending' }, { label: { ar: 'اتوافق عليه', en: 'Approved' }, value: 'approved' }, { label: { ar: 'اترفض', en: 'Rejected' }, value: 'rejected' }] },
    { name: 'reason', type: 'textarea' },
    { name: 'decidedBy', type: 'relationship', relationTo: 'users' },
    { name: 'decidedAt', type: 'date' },
  ],
  endpoints: [
    {
      path: '/pending-count',
      method: 'get',
      handler: async (req) => {
        if (!canReview(req.user) && !isDev(req.user)) return Response.json({ count: 0 })
        const where: Where = canReview(req.user) ? { status: { equals: 'pending' } } : { and: [{ developer: { equals: devOf(req.user) } }, { status: { equals: 'pending' } }] }
        const r = await req.payload.count({ collection: 'dev-requests', where, overrideAccess: true, req })
        return Response.json({ count: r.totalDocs })
      },
    },
    {
      path: '/:id/diff',
      method: 'get',
      handler: async (req) => {
        const r = await req.payload.findByID({ collection: 'dev-requests', id: Number(req.routeParams?.id), depth: 0, overrideAccess: false, user: req.user, req, disableErrors: true })
        if (!r) return Response.json({ error: 'not found' }, { status: 404 })
        return Response.json(await diff(req, r as Doc))
      },
    },
    {
      path: '/:id/decide',
      method: 'post',
      handler: async (req) => {
        if (!canReview(req.user)) return Response.json({ error: 'forbidden' }, { status: 403 })
        const body = (await req.json?.().catch(() => ({}))) as { approve?: boolean; reason?: string }
        const r = (await req.payload.findByID({ collection: 'dev-requests', id: Number(req.routeParams?.id), depth: 0, overrideAccess: true, req, disableErrors: true })) as Doc | null
        if (!r) return Response.json({ error: 'not found' }, { status: 404 })
        if (r.status !== 'pending') return Response.json({ error: 'الطلب ده اتقرر قبل كده.' }, { status: 409 })
        const reason = String(body.reason || '').trim().slice(0, 1000)
        if (!body.approve && !reason) return Response.json({ error: 'اكتب سبب الرفض علشان المطوّر يعرف يصلّح إيه.' }, { status: 400 })
        if (body.approve) {
          try {
            await approveRequest(req, r)
          } catch (e) {
            // e.g. the publish checklist (price, permit, map, photo): tell the reviewer what's missing
            return Response.json({ error: (e as Error).message }, { status: 400 })
          }
        }
        const status = body.approve ? 'approved' : 'rejected'
        await req.payload.update({ collection: 'dev-requests', id: r.id, overrideAccess: true, req, data: { status, reason: reason || null, decidedBy: (req.user as Doc).id, decidedAt: new Date().toISOString() } as any })
        const what = { create: 'إضافة', update: 'تعديل', delete: 'حذف' }[r.action as 'create'] || ''
        const line = body.approve ? `✅ اتوافق على طلب ${what} «${r.title}».${reason ? ` ملاحظة: ${reason}` : ''}` : `❌ اترفض طلب ${what} «${r.title}». السبب: ${reason}`
        const owner = Number(typeof r.requestedBy === 'object' ? r.requestedBy?.id : r.requestedBy)
        if (owner) {
          await postToThread(req, owner, line, r.id)
          const u = (await req.payload.findByID({ collection: 'users', id: owner, depth: 0, overrideAccess: true, req, disableErrors: true })) as Doc | null
          if (u?.email) await notifyN8n(req.payload, 'dev.request.decided', { to: [{ email: u.email, name: u.name || '' }], text: line, url: siteUrl('/admin/requests') })
        }
        return Response.json({ ok: true, status })
      },
    },
    {
      // a developer can't delete: it asks, and the team decides
      path: '/ask-delete',
      method: 'post',
      handler: async (req) => {
        const d = devOf(req.user)
        if (!d) return Response.json({ error: 'forbidden' }, { status: 403 })
        const body = (await req.json?.().catch(() => ({}))) as { kind?: string; id?: number }
        if (body.kind !== 'project' && body.kind !== 'property') return Response.json({ error: 'bad kind' }, { status: 400 })
        const doc = (await req.payload.findByID({ collection: kindCollection[body.kind], id: Number(body.id), depth: 0, draft: true, overrideAccess: true, req, disableErrors: true })) as Doc | null
        if (!doc || Number(typeof doc.developer === 'object' ? doc.developer?.id : doc.developer) !== d) return Response.json({ error: 'ده مش من مشاريعك.' }, { status: 403 })
        const title = typeof doc.title === 'string' ? doc.title : doc.title?.ar || ''
        await recordDevRequest(req, { kind: body.kind, action: 'delete', targetId: doc.id, title })
        return Response.json({ ok: true })
      },
    },
  ],
}
