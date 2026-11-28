import { getPayload } from 'payload'
import config from '@payload-config'
import { cache } from 'react'

export const getPayloadClient = cache(async () => getPayload({ config }))

export const getSettings = cache(async (lang: 'ar' | 'en' = 'ar') => {
  const payload = await getPayloadClient()
  return payload.findGlobal({ slug: 'site-settings', locale: lang })
})
