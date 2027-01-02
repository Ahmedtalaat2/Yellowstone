import { APIError, type CollectionAfterChangeHook, type CollectionBeforeChangeHook, type PayloadRequest } from 'payload'
import { devOf, isDev } from '../access'
import { notifyN8n, siteUrl } from './notify'

type Doc = Record<string, any>
export type ReqKind = 'project' | 'property' | 'developer'
export type ReqAction = 'create' | 'update' | 'delete'

export const kindCollection = { project: 'projects', property: 'properties', developer: 'developers' } as const
const titleOf = (v: unknown) => (typeof v === 'string' ? v : v && typeof v === 'object' ? (v as Doc).ar || (v as Doc).en || '' : '')
const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as Doc).id : v)

/** What a developer account may change on its own company profile. */
export const devProfileFields = ['name', 'logo', 'shortDescription', 'foundedYear', 'headquarters', 'dldNumber', 'description', 'nameEn', 'shortDescriptionEn', 'headquartersEn', 'descriptionEn'] as const

/**
 * One open request per item: a second save of the same item updates the open request
 * (the approver always sees the latest change), a decided one starts a new request.
 */
export async function recordDevRequest(
  req: PayloadRequest,
  r: { kind: ReqKind; action: ReqAction; targetId: number; title: string; changes?: Doc | null },
) {
  const devId = devOf(req.user)
  if (!devId) return null
  const { payload } = req
  const open = await payload.find({
    collection: 'dev-requests',
    where: { and: [{ kind: { equals: r.kind } }, { targetId: { equals: r.targetId } }, { status: { equals: 'pending' } }] },
    limit: 1,
    depth: 0,
    overrideAccess: true,
    req,
  })
  const prev = open.docs[0] as Doc | undefined
  // "create" stays "create" until approved, and a delete request wins over edits
  const action: ReqAction = prev?.action === 'create' && r.action === 'update' ? 'create' : r.action
  const data = {
    kind: r.kind,
    action,
    targetId: r.targetId,
    title: r.title || prev?.title || '',
    developer: devId,
    requestedBy: (req.user as Doc).id,
    changes: r.changes ?? null,
    locale: req.locale === 'en' ? 'en' : 'ar',
    status: 'pending',
  }
  const doc = prev
    ? await payload.update({ collection: 'dev-requests', id: prev.id, data: data as any, overrideAccess: true, req })
    : await payload.create({ collection: 'dev-requests', data: data as any, overrideAccess: true, req })
  if (!prev) {
    const dev = await payload.findByID({ collection: 'developers', id: devId, depth: 0, overrideAccess: true, req, disableErrors: true })
    await notifyN8n(payload, 'dev.request', {
      developer: titleOf((dev as Doc | null)?.name),
      title: data.title,
      kind: r.kind,
      action,
      url: siteUrl(`/admin/requests?id=${doc.id}`),
    })
  }
  return doc
}

/** Projects / units: a developer account only saves drafts of its own items. */
export async function devListingGuard(kind: 'project' | 'property', data: Doc, originalDoc: Doc | undefined, operation: string, req: PayloadRequest) {
  const devId = devOf(req.user)
  if (!isDev(req.user)) return
  if (!devId) throw new APIError('الحساب ده مش مربوط بشركة تطوير. كلّم الإدارة.', 403, null, true)
  if (operation === 'update' && originalDoc && Number(idOf(originalDoc.developer)) !== devId) throw new APIError('ده مش من مشاريعك.', 403, null, true)
  const q = req.query as Doc | undefined
  const asDraft = q?.draft === 'true' || q?.draft === true
  if (data._status === 'published' || (operation === 'update' && !asDraft)) {
    throw new APIError('حسابات المطورين بتحفظ مسودة بس. اضغط «حفظ مسودة» وهيوصل طلب للإدارة توافق عليه.', 403, null, true)
  }
  data._status = 'draft'
  data.developer = devId
  // fields only our team sets
  for (const k of ['featured', 'sortOrder', 'rating', 'aiReviewed']) if (k in data) data[k] = originalDoc?.[k] ?? null
  // a unit can only be put under one of the developer's own projects
  const proj = idOf(data.project)
  if (kind === 'property' && proj && String(proj) !== String(idOf(originalDoc?.project))) {
    const p = await req.payload.findByID({ collection: 'projects', id: proj as number, depth: 0, draft: true, overrideAccess: true, req, disableErrors: true })
    if (!p || Number(idOf((p as Doc).developer)) !== devId) throw new APIError('اختار مشروع من مشاريعك.', 403, null, true)
  }
}

/** After a developer saves a project / unit draft: open (or refresh) the request. */
export const devListingAfterChange =
  (kind: 'project' | 'property'): CollectionAfterChangeHook =>
  async ({ doc, operation, req, context }) => {
    if (context?.enSync || !isDev(req.user)) return doc
    await recordDevRequest(req, { kind, action: operation === 'create' ? 'create' : 'update', targetId: doc.id, title: titleOf(doc.title) })
    return doc
  }

/**
 * Developer profile: a developer account's edits are not saved on the profile.
 * They go into a request, and the profile changes only after approval.
 */
export const developerBeforeChange: CollectionBeforeChangeHook = async ({ data, originalDoc, operation, req, context }) => {
  if (context?.enSync || !isDev(req.user)) return data
  const devId = devOf(req.user)
  if (operation !== 'update' || !originalDoc || Number(originalDoc.id) !== devId) throw new APIError('تقدر تعدّل بيانات شركتك بس.', 403, null, true)
  const changes: Doc = {}
  for (const k of devProfileFields) {
    if (!(k in (data || {}))) continue
    const a = JSON.stringify(idOf(data[k]) ?? null)
    const b = JSON.stringify(idOf(originalDoc[k]) ?? null)
    if (a !== b) changes[k] = k === 'logo' ? idOf(data[k]) ?? null : data[k]
  }
  if (Object.keys(changes).length) {
    await recordDevRequest(req, { kind: 'developer', action: 'update', targetId: devId!, title: titleOf(originalDoc.name), changes })
  }
  // nothing changes on the live profile until approved
  return { ...originalDoc }
}

/** Approve: publish the latest draft / apply the profile change / delete. Runs as the approver (publish checklist applies). */
export async function approveRequest(req: PayloadRequest, r: Doc) {
  const collection = kindCollection[r.kind as ReqKind]
  const { payload } = req
  if (r.action === 'delete') {
    await payload.delete({ collection, id: r.targetId, overrideAccess: true, req })
  } else if (r.kind === 'developer') {
    await payload.update({ collection: 'developers', id: r.targetId, data: (r.changes || {}) as any, locale: r.locale || 'ar', overrideAccess: true, req })
  } else {
    await payload.update({ collection, id: r.targetId, data: { _status: 'published' } as any, overrideAccess: true, req })
  }
}

/** Post a line from the team into the developer's chat (decisions, with the request linked). */
export async function postToThread(req: PayloadRequest, ownerId: number, body: string, requestId?: number) {
  await req.payload.create({
    collection: 'messages',
    overrideAccess: true,
    req,
    data: { thread: ownerId, from: (req.user as Doc)?.id ?? null, body, request: requestId ?? null, seenByTeam: true, seenByOwner: false } as any,
  })
}
