import type { CollectionConfig } from 'payload'
import { isAdmin } from '../access'

/** One row each time a published project / unit price changes. Written by the system, never by hand. */
export const PriceHistory: CollectionConfig = {
  slug: 'price-history',
  labels: { singular: { ar: 'تغيير سعر', en: 'Price change' }, plural: { ar: 'تاريخ الأسعار', en: 'Price history' } },
  admin: { hidden: true },
  access: { read: () => true, create: () => false, update: () => false, delete: ({ req }) => isAdmin(req.user as never) },
  timestamps: true,
  fields: [
    { name: 'kind', type: 'select', required: true, index: true, options: [{ label: 'project', value: 'project' }, { label: 'property', value: 'property' }] },
    { name: 'refId', type: 'number', required: true, index: true },
    { name: 'price', type: 'number', required: true },
    { name: 'previous', type: 'number' },
    { name: 'purpose', type: 'select', defaultValue: 'sale', options: [{ label: 'sale', value: 'sale' }, { label: 'rent', value: 'rent' }] },
    { name: 'date', type: 'date', required: true, index: true },
  ],
}
