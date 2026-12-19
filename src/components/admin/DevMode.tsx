'use client'
import React, { useEffect } from 'react'
import { useAuth } from '@payloadcms/ui'

/** Developer accounts: mark the page so CSS hides what they can't use (publish, delete, featured…). */
export function DevMode({ children }: { children?: React.ReactNode }) {
  const { user } = useAuth() as { user: { role?: string } | null }
  const dev = user?.role === 'developer'
  useEffect(() => {
    document.body.classList.toggle('ys-dev', dev)
  }, [dev])
  return <>{children}</>
}
