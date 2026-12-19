import type { Access, FieldAccess, PayloadRequest, Where } from 'payload'

/** Sections an employee can be given. The manager (admin) always has everything. */
export const sectionOptions = [
  { label: { ar: 'المشاريع', en: 'Projects' }, value: 'projects' },
  { label: { ar: 'الوحدات', en: 'Units' }, value: 'properties' },
  { label: { ar: 'المقالات والأخبار', en: 'Blog' }, value: 'posts' },
  { label: { ar: 'المناطق والمطوّرين', en: 'Areas & developers' }, value: 'catalog' },
  { label: { ar: 'الصور والملفات', en: 'Media library' }, value: 'media' },
  { label: { ar: 'كل الليدز', en: 'All leads' }, value: 'leads_all' },
  { label: { ar: 'الليدز المسندة ليه بس', en: 'Own leads only' }, value: 'leads_own' },
  { label: { ar: 'المسجلين والاستشارات', en: 'Members & bookings' }, value: 'clients' },
  { label: { ar: 'إعدادات الموقع', en: 'Site settings' }, value: 'settings' },
] as const

export type Section = (typeof sectionOptions)[number]['value']

type U = { id?: number | string; role?: string | null; permissions?: string[] | null } | null | undefined

/** Anyone logged into the dashboard: staff, manager or a developer company account. */
export const isDashUser = (u: unknown) => Boolean(u) && (u as { collection?: string }).collection !== 'members'

/** A developer company account: sees and edits only its own developer's data, every change is a request. */
export const isDev = (u: unknown) => isDashUser(u) && (u as { role?: string }).role === 'developer'
/** The developer id a developer account belongs to (null for anyone else). */
export const devOf = (u: unknown): number | null => {
  if (!isDev(u)) return null
  const d = (u as { developer?: unknown }).developer
  const id = d && typeof d === 'object' ? (d as { id?: unknown }).id : d
  return id == null || id === '' ? null : Number(id)
}

/** Staff = our own team in the dashboard (not site members, not developer accounts). */
export const isStaff = (u: unknown) => isDashUser(u) && !isDev(u)
export const staffReq = (req: PayloadRequest) => isStaff(req.user)

export const isAdmin = (u: U) => isStaff(u) && u?.role === 'admin'
export const has = (u: U, ...s: Section[]) => isStaff(u) && (isAdmin(u) || s.some((x) => u?.permissions?.includes(x)))

const user = (req: PayloadRequest) => req.user as U

export const adminOnly: Access = ({ req }) => isAdmin(user(req))
export const adminOnlyField: FieldAccess = ({ req }) => isAdmin(user(req))
export const canSection =
  (...s: Section[]): Access =>
  ({ req }) =>
    has(user(req), ...s)

/** Hide a collection from the sidebar for staff without the section. */
export const hiddenUnless =
  (...s: Section[]) =>
  ({ user: u }: { user: unknown }) =>
    !has(u as U, ...s)

/** Leads: all, only the ones assigned to me, or none. */
export const leadsScope: Access = ({ req }) => {
  const u = user(req)
  if (has(u, 'leads_all')) return true
  if (has(u, 'leads_own') && u?.id != null) return { assignedTo: { equals: u.id } } as Where
  return false
}

/** Users: manager sees everyone, staff and developers only themselves (to change their own password). */
export const selfOrAdmin: Access = ({ req }) => {
  const u = user(req)
  if (!u || !isDashUser(u)) return false
  if (isAdmin(u)) return true
  return { id: { equals: u.id } } as Where
}

/** Read for listings: our team sees all, a developer account only its own items, the public published only. */
export const listingRead: Access = ({ req }) => {
  if (staffReq(req)) return true
  const d = devOf(req.user)
  if (d) return { developer: { equals: d } } as Where
  if (isDev(req.user)) return false
  return { _status: { equals: 'published' } } as Where
}

/** Create/update for listings: staff with the section, or a developer on its own items (never publishing). */
export const listingWrite =
  (...s: Section[]): Access =>
  ({ req, data }) => {
    if (has(user(req), ...s)) return true
    const d = devOf(req.user)
    if (!d) return false
    if ((data as { _status?: string } | undefined)?._status === 'published') return false
    return { developer: { equals: d } } as Where
  }

/** Sidebar: shown to staff with the section and to developer accounts. */
export const hiddenUnlessDev =
  (...s: Section[]) =>
  ({ user: u }: { user: unknown }) =>
    !(isDev(u) || has(u as U, ...s))
