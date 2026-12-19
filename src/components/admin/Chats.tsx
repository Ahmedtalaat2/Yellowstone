import React from 'react'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import { ChatsClient } from './ChatsClient'

/** «المحادثات»: one conversation per person (each developer, each employee) with our team. */
export async function Chats({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req } = initPageResult
  const user = req.user as any
  if (!user) redirect('/admin/login')
  return (
    <DefaultTemplate i18n={req.i18n} locale={initPageResult.locale} params={params} payload={req.payload} permissions={initPageResult.permissions} searchParams={searchParams} user={user} visibleEntities={initPageResult.visibleEntities}>
      <ChatsClient />
    </DefaultTemplate>
  )
}
