import { revalidatePath, revalidateTag } from 'next/cache'

/** Clears the site's page + data cache so a saved project, post, area or setting shows on the website right away. */
const refresh = () => {
  try {
    revalidateTag('site', { expire: 0 })
    revalidatePath('/', 'layout')
  } catch {
    // not inside a Next.js request (e.g. a seed script): pages refresh on their own within a few minutes
  }
}

export const refreshSite = {
  afterChange: [({ doc }: { doc: unknown }) => { refresh(); return doc }],
  afterDelete: [({ doc }: { doc: unknown }) => { refresh(); return doc }],
}

export const refreshSiteGlobal = {
  afterChange: [({ doc }: { doc: unknown }) => { refresh(); return doc }],
}
