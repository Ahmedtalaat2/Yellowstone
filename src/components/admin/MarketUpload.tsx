import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import { isAdmin } from '../../access'
import { MarketUploadClient } from './MarketUploadClient'

/** «أرقام السوق» (manager only): upload the official DLD CSV to fill the market page. */
export async function MarketUpload({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  const user = req.user as any
  if (!user) redirect('/admin/login')
  if (!isAdmin(user)) redirect('/admin')
  return (
    <DefaultTemplate i18n={req.i18n} locale={initPageResult.locale} params={params} payload={req.payload} permissions={initPageResult.permissions} searchParams={searchParams} user={user} visibleEntities={initPageResult.visibleEntities}>
      <MarketUploadClient />
    </DefaultTemplate>
  )
}
