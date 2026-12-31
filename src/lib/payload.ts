import { getPayload, type CollectionSlug, type DataFromCollectionSlug, type PaginatedDocs } from 'payload'
import config from '@payload-config'
import { unstable_cache } from 'next/cache'
import { cache } from 'react'
import type { SiteSetting } from '@/payload-types'

/**
 * Set only while GitHub builds the image (BUILD_NO_DB=1): the database is closed to the internet,
 * so no page is made at build time. Each page is made on its first visit and then cached as usual.
 */
export const noDbAtBuild = process.env.BUILD_NO_DB === '1'

export const getPayloadClient = cache(async () => getPayload({ config }))

/** Everything the public site reads is cached under this tag; saving in the admin clears it (src/hooks/refreshSite.ts). */
export const SITE_TAG = 'site'

export const getSettings = cache((lang: 'ar' | 'en' = 'ar') =>
  unstable_cache(
    async () => {
      // the Dubai Pulse key / secret, the mail login and the Google / Apple sign-in keys never reach a page
      const { dldApiKey: _k, dldApiSecret: _s, dldSyncStatus: _t, dldLastSync: _l, smtpUser: _u, smtpPass: _p, mailStatus: _ms, chatWebhookUrl: _cu, chatWebhookSecret: _cs, googleClientSecret: _gs, applePrivateKey: _ak, googleClientId: _gi, appleClientId: _ai, appleTeamId: _at, appleKeyId: _ak2, ...rest } = (await (await getPayloadClient()).findGlobal({ slug: 'site-settings', locale: lang })) as unknown as Record<string, unknown>
      return rest as unknown as SiteSetting
    },
    ['settings2', lang],
    { tags: [SITE_TAG], revalidate: 600 },
  )(),
)

type FindArgs = Parameters<Awaited<ReturnType<typeof getPayloadClient>>['find']>[0]

/** payload.find for public pages, cached (the database is far from the server, so each query costs ~0.5s). */
export function cachedFind<S extends CollectionSlug>(args: Omit<FindArgs, 'collection'> & { collection: S }): Promise<PaginatedDocs<DataFromCollectionSlug<S>>> {
  const run = async () => (await getPayloadClient()).find(args as FindArgs)
  return unstable_cache(run, ['find', JSON.stringify(args)], { tags: [SITE_TAG], revalidate: 600 })() as never
}

/** On the English site, hide posts that were never translated (their title is still Arabic). */
export const onlyTranslated = <T extends { title?: string | null }>(lang: string, docs: T[]) =>
  lang === 'en' ? docs.filter((d) => !/[\u0600-\u06FF]/.test(d.title || '')) : docs

/** The company's own brokers that are marked to show on the site. */
export async function companyBrokers(lang: 'ar' | 'en') {
  const r = await cachedFind({ collection: 'brokers', overrideAccess: false, where: { active: { equals: true } }, sort: ['sortOrder', 'createdAt'], limit: 200, depth: 1, locale: lang })
  return r.docs.filter((b) => b.name)
}
