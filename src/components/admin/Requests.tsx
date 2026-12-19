import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import { has, isDev } from '../../access'
import { RequestsClient } from './RequestsClient'

/** «طلبات المطورين»: the team approves / rejects; a developer account sees its own requests («طلباتي»). */
export async function Requests({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  const user = req.user as any
  if (!user) redirect('/admin/login')
  const reviewer = has(user, 'projects')
  return (
    <DefaultTemplate i18n={req.i18n} locale={initPageResult.locale} params={params} payload={req.payload} permissions={initPageResult.permissions} searchParams={searchParams} user={user} visibleEntities={initPageResult.visibleEntities}>
      <RequestsClient reviewer={reviewer} dev={isDev(user)} />
    </DefaultTemplate>
  )
}
