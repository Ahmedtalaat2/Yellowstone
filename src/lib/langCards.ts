import type { Field } from 'payload'

/** The Arabic and English parts of an admin form (Ahmed, 2027-01-02): two cards, one under the other. */
export const arCard = (fields: Field[]): Field => ({ type: 'collapsible', label: 'عربي', admin: { className: 'ys-lang-card' }, fields })
export const enCard = (fields: Field[]): Field => ({ type: 'collapsible', label: 'English', admin: { className: 'ys-lang-card ys-en' }, fields })
/** the English twin of a text in a list row, beside the Arabic one */
export const enText = (name: string, placeholder?: string): Field => ({ name, type: 'text', label: 'English', admin: { className: 'ys-ltr', ...(placeholder ? { placeholder } : {}) } })
