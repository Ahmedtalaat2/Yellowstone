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

/** Staff = someone logged into the dashboard (site members are a different collection). */
export const isStaff = (u: unknown) => Boolean(u) && (u as { collection?: string }).collection !== 'members'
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

/** Users: manager sees everyone, staff only themselves (to change their own password). */
export const selfOrAdmin: Access = ({ req }) => {
  const u = user(req)
  if (!u || !isStaff(u)) return false
  if (isAdmin(u)) return true
  return { id: { equals: u.id } } as Where
}
