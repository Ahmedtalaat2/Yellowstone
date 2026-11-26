'use client'
import { useState } from 'react'

type Variant = 'viewing' | 'recommendations' | 'contact' | 'brochure'

const copy: Record<Variant, { btn: string; ok: string }> = {
  viewing: { btn: 'احجز معاينة خاصة', ok: 'تم استلام طلبك. سيتواصل معك أحد مستشارينا خلال وقت قصير.' },
  recommendations: { btn: 'أرسلوا لي الترشيحات', ok: 'شكراً لك! سنرسل لك أنسب المشاريع على واتساب قريباً.' },
  contact: { btn: 'إرسال', ok: 'تم إرسال رسالتك بنجاح، وسنعود إليك في أقرب وقت.' },
  brochure: { btn: 'أرسلوا لي البروشور', ok: 'تم! سيصلك البروشور وخطة السداد على واتساب.' },
}

export function LeadForm({ variant = 'contact', projectId, brochureUrl }: { variant?: Variant; projectId?: number; brochureUrl?: string }) {
  const [state, setState] = useState<'idle' | 'sending' | 'ok' | 'err'>('idle')

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    if (fd.get('website')) return // honeypot
    setState('sending')
    const qs = new URLSearchParams(window.location.search)
    const body = {
      name: fd.get('name'),
      phone: fd.get('phone'),
      email: fd.get('email') || undefined,
      budget: fd.get('budget') || undefined,
      preferredArea: fd.get('preferredArea') || undefined,
      preferredTime: fd.get('preferredTime') || undefined,
      message: fd.get('message') || undefined,
      project: projectId,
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
      <input className="input" name="name" placeholder="الاسم الكامل" required aria-label="الاسم" />
      <input className="input ltr" name="phone" type="tel" placeholder="+971 5X XXX XXXX" required aria-label="رقم الجوال" style={{ textAlign: 'right' }} />
      {variant === 'recommendations' && (
        <>
          <select className="input" name="budget" aria-label="الميزانية" defaultValue="">
            <option value="" disabled>الميزانية</option>
            <option>أقل من مليون درهم</option>
            <option>1 - 2 مليون درهم</option>
            <option>2 - 5 مليون درهم</option>
            <option>أكثر من 5 مليون درهم</option>
          </select>
          <input className="input" name="preferredArea" placeholder="المنطقة المفضلة" aria-label="المنطقة المفضلة" />
        </>
      )}
      {variant === 'viewing' && (
        <select className="input" name="preferredTime" aria-label="أفضل وقت للتواصل" defaultValue="">
          <option value="" disabled>أفضل وقت للتواصل</option>
          <option>صباحاً</option>
          <option>بعد الظهر</option>
          <option>مساءً</option>
        </select>
      )}
      {variant === 'contact' && (
        <>
          <input className="input full" name="email" type="email" placeholder="البريد الإلكتروني (اختياري)" aria-label="البريد الإلكتروني" />
          <textarea className="input full" name="message" placeholder="كيف يمكننا مساعدتك؟" aria-label="الرسالة" />
        </>
      )}
      <button className={`btn btn-block ${variant === 'brochure' ? 'btn-gold' : 'btn-primary'} full`} disabled={state === 'sending'}>
        {state === 'sending' ? 'جارٍ الإرسال…' : copy[variant].btn}
      </button>
      {state === 'err' && <p className="form-err full">تعذّر الإرسال، حاول مرة أخرى أو راسلنا على واتساب.</p>}
    </form>
  )
}
