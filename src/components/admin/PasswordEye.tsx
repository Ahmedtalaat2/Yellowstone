'use client'
import { useEffect } from 'react'
import { tr } from './dict'

/** Adds an eye button to every password box in the admin (login, staff, account, reset) to show/hide what was typed. */
const EYE = '<svg viewBox="0 0 576 512" aria-hidden="true"><path fill="currentColor" d="M288 32c-80.8 0-145.5 36.8-192.6 80.6C48.6 156 17.3 208 2.5 243.7c-3.3 7.9-3.3 16.7 0 24.6C17.3 304 48.6 356 95.4 399.4 142.5 443.2 207.2 480 288 480s145.5-36.8 192.6-80.6c46.8-43.5 78.1-95.4 93-131.1 3.3-7.9 3.3-16.7 0-24.6-14.9-35.7-46.2-87.7-93-131.1C433.5 68.8 368.8 32 288 32zM144 256a144 144 0 1 1 288 0 144 144 0 1 1-288 0zm144-64a64 64 0 1 0 0 128 64 64 0 1 0 0-128z"/></svg>'
const EYE_OFF = '<svg viewBox="0 0 640 512" aria-hidden="true"><path fill="currentColor" d="M38.8 5.1C28.4-3.1 13.3-1.2 5.1 9.2s-6.3 25.5 4.1 33.7l592 464c10.4 8.2 25.5 6.3 33.7-4.1s6.3-25.5-4.1-33.7L525.6 386.7c39.6-40.6 66.4-86.1 79.9-118.4 3.3-7.9 3.3-16.7 0-24.6-14.9-35.7-46.2-87.7-93-131.1C465.5 68.8 400.8 32 320 32c-68.2 0-125 26.3-169.3 60.8L38.8 5.1zM223.1 149.5C248.6 126.2 282.7 112 320 112c79.5 0 144 64.5 144 144 0 24.9-6.3 48.3-17.4 68.7L408 294.5c8.4-19.3 10.6-41.4 4.8-63.3-11.1-41.5-47.8-69.4-88.6-71.1-5.8-.2-9.2 6.1-7.4 11.7 2.1 6.4 3.3 13.2 3.3 20.3 0 10.2-2.4 19.8-6.6 28.3l-90.3-70.8zM373 389.9c-16.4 6.5-34.3 10.1-53 10.1-79.5 0-144-64.5-144-144 0-6.9.5-13.6 1.4-20.2L83.1 161.5C60.3 191.2 44 220.8 34.5 243.7c-3.3 7.9-3.3 16.7 0 24.6 14.9 35.7 46.2 87.7 93 131.1C174.5 443.2 239.2 480 320 480c47.8 0 89.9-12.9 126.2-32.5L373 389.9z"/></svg>'

export function PasswordEye({ children }: { children?: React.ReactNode }) {
  useEffect(() => {
    const lang = () => document.documentElement.lang || 'ar'
    const setUp = (input: HTMLInputElement) => {
      if (input.dataset.ysEye) return
      const box = input.parentElement
      if (!box) return
      input.dataset.ysEye = '1'
      input.classList.add('ys-has-eye')
      if (getComputedStyle(box).position === 'static') box.style.position = 'relative'
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'ys-eye'
      const paint = () => {
        const shown = input.type === 'text'
        btn.innerHTML = shown ? EYE_OFF : EYE
        const l = tr(lang(), shown ? 'إخفاء كلمة السر' : 'إظهار كلمة السر')
        btn.title = l
        btn.setAttribute('aria-label', l)
        btn.setAttribute('aria-pressed', String(shown))
      }
      btn.addEventListener('mousedown', (e) => e.preventDefault()) // keep the cursor in the box
      btn.addEventListener('click', () => {
        input.type = input.type === 'password' ? 'text' : 'password'
        paint()
      })
      paint()
      input.insertAdjacentElement('afterend', btn)
    }
    const scan = () => document.querySelectorAll<HTMLInputElement>('input[type="password"]:not([data-ys-eye])').forEach(setUp)
    scan()
    const mo = new MutationObserver(scan)
    mo.observe(document.body, { childList: true, subtree: true })
    return () => mo.disconnect()
  }, [])
  return <>{children}</>
}
