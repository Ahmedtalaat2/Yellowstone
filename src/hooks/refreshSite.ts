import { revalidatePath } from 'next/cache'

/** Clears the site's page cache so a saved project, post, area or setting shows on the website right away. */
const refresh = () => {
  try {
    revalidatePath('/', 'layout')
  } catch {
    // not inside a Next.js request (e.g. a seed script): pages refresh on their own within a minute
  }
}

export const refreshSite = {
  afterChange: [({ doc }: { doc: unknown }) => { refresh(); return doc }],
  afterDelete: [({ doc }: { doc: unknown }) => { refresh(); return doc }],
}

export const refreshSiteGlobal = {
  afterChange: [({ doc }: { doc: unknown }) => { refresh(); return doc }],
}
