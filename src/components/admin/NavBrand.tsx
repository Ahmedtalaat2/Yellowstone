import React from 'react'
import type { Payload } from 'payload'
import { Lockup } from './Logo'
import { adminAr, adminDots } from './fonts'

/** Top of the sidebar: logo + global admin font + "new leads" badge on the Leads link. */
export async function NavBrand({ payload, user, i18n }: { payload: Payload; user?: any; i18n?: { language?: string } }) {
  let fresh = 0
  try {
    const r = await payload.count({ collection: 'leads', where: { leadStatus: { equals: 'new' } }, overrideAccess: false, user })
    fresh = r.totalDocs
  } catch {}
  const css = `:root{--font-body:${adminAr.style.fontFamily};--font-dots:${adminDots.style.fontFamily};}` +
    (fresh > 0 ? `#nav-clients .nav__link-label::after{content:"${fresh} ${i18n?.language === 'en' ? 'new' : 'جديد'}";}` : '')
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: css }} />
      <a href="/admin" className="ys-nav-brand" aria-label="Jisrix Admin">
        <Lockup />
      </a>
    </>
  )
}
