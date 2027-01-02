'use client'
import { useState } from 'react'
import { FormSelect } from './FormSelect'
import { useT } from './LangProvider'
import { latinDigits } from '@/lib/contact'

type Variant = 'viewing' | 'recommendations' | 'contact' | 'brochure'

export function LeadForm({ variant = 'contact', projectId, propertyId, brochureUrl }: { variant?: Variant; projectId?: number; propertyId?: number; brochureUrl?: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err' | 'phone'>('idle')
  const f = useT().form
  const copy = { viewing: f.viewing, recommendations: f.recommendations, contact: f.contact, brochure: f.brochure }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    if (fd.get('website')) return // honeypot
    const phone = latinDigits(String(fd.get('phone') || '')).trim()
    if (phone.replace(/\D/g, '').length < 7) { setState('phone'); e.currentTarget.querySelector<HTMLInputElement>('[name=phone]')?.focus(); return }
    setState('sending')
    const qs = new URLSearchParams(window.location.search)
    const body = {
      name: fd.get('name'),
      phone,
      email: fd.get('email') || undefined,
      budget: fd.get('budget') || undefined,
      preferredArea: fd.get('preferredArea') || undefined,
      preferredTime: fd.get('preferredTime') || undefined,
      message: fd.get('message') || undefined,
      project: projectId,
      property: propertyId,
      source: variant === 'contact' ? 'website' : variant,
      pageUrl: window.location.href,
      utmSource: qs.get('utm_source') || undefined,
      utmCampaign: qs.get('utm_campaign') || undefined,
    }
    try {
      const r = await fetch('/api/leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      if (!r.ok) throw new Error()
      setState('ok')
      if (variant === 'brochure' && brochureUrl) window.open(brochureUrl, '_blank')
      const w = window as unknown as { fbq?: (...a: unknown[]) => void; gtag?: (...a: unknown[]) => void }
      w.fbq?.('track', 'Lead')
      w.gtag?.('event', 'generate_lead', { method: variant })
    } catch {
      setState('err')
    }
  }

  if (state === 'ok') return <div className="form-ok">{copy[variant].ok}</div>

  return (
    <form onSubmit={submit} className={variant === 'recommendations' || variant === 'contact' ? 'form-grid' : ''} style={variant === 'viewing' || variant === 'brochure' ? { display: 'flex', flexDirection: 'column', gap: 10 } : undefined}>
      <input type="text" name="website" tabIndex={-1} autoComplete="off" style={{ display: 'none' }} />
      <input className="input" name="name" placeholder={f.name} required aria-label={f.nameL} />
      <input className="input ltr" name="phone" type="tel" placeholder="+971 5X XXX XXXX" required aria-label={f.phone} style={{ textAlign: 'start' }} />
      {variant === 'recommendations' && (
        <>
          <FormSelect className="input" name="budget" label={f.budget} options={f.budgets.map((l) => ({ v: l, l }))} />
          <input className="input" name="preferredArea" placeholder={f.area} aria-label={f.area} />
        </>
      )}
      {variant === 'viewing' && (
        <FormSelect className="input" name="preferredTime" label={f.time} options={f.times.map((l) => ({ v: l, l }))} />
      )}
      {variant === 'contact' && (
        <>
          <input className="input full" name="email" type="email" placeholder={f.email} aria-label={f.emailL} />
          <textarea className="input full" name="message" placeholder={f.message} aria-label={f.messageL} />
        </>
      )}
      <button className={`btn btn-block ${variant === 'brochure' ? 'btn-gold' : 'btn-dark'} full`} disabled={state === 'sending'}>
        {state === 'sending' ? f.sending : copy[variant].btn}
      </button>
      {state === 'phone' && <p className="form-err full" role="alert">{f.badPhone}</p>}
      {state === 'err' && <p className="form-err full">{f.err}</p>}
    </form>
  )
}
