import React from 'react'

/** Shown under the admin login form: "forgot password" opens the GitHub-key login. */
export function RecoverLink() {
  return (
    <p style={{ textAlign: 'center', marginTop: 20 }}>
      <a href="/admin-recover" style={{ color: 'var(--ys-ink, #0D1411)', textDecoration: 'underline' }}>
        نسيت كلمة السر؟ ادخل بمفتاح جيت هاب
      </a>
    </p>
  )
}
