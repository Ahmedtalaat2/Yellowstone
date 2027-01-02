import type { Field } from 'payload'

/** The Arabic and English parts of an admin form (Ahmed, 2027-01-02): two cards, one under the other. */
export const arCard = (fields: Field[]): Field => ({ type: 'collapsible', label: 'عربي', admin: { className: 'ys-lang-card' }, fields })
export const enCard = (fields: Field[]): Field => ({ type: 'collapsible', label: 'English', admin: { className: 'ys-lang-card ys-en' }, fields })
/** the English twin of a text in a list row, beside the Arabic one */
export const enText = (name: string, placeholder?: string): Field => ({ name, type: 'text', label: 'English', admin: { className: 'ys-ltr', ...(placeholder ? { placeholder } : {}) } })

const KIT = '/components/admin/FormKit#'
/** quick inputs (components/admin/FormKit.tsx): `quick(field, 'ChoiceChips')` swaps the look of a field, `kit('PlanQuick')` adds a helper */
export const quick = (field: any, name: string, clientProps?: Record<string, unknown>): Field => ({ ...field, admin: { ...field.admin, components: { ...field.admin?.components, Field: { path: KIT + name, clientProps } } } })
export const kit = (name: string, clientProps?: Record<string, unknown>): Field => ({ name: `kit${name}`, type: 'ui', admin: { components: { Field: { path: KIT + name, clientProps } } } })
export const priceHint = { components: { afterInput: [KIT + 'PriceHint'] } }
/** a closed part of the "more details" tab */
export const more = (label: { ar: string; en: string } | string, fields: Field[], admin: Record<string, unknown> = {}): Field => ({ type: 'collapsible', label, admin: { initCollapsed: true, ...admin }, fields })
