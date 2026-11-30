export const metadata = { title: 'دخول المدير · Yellowstone', robots: { index: false, follow: false } }

export default function RecoverLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <body style={{ margin: 0, background: '#fff', color: '#0D1411', fontFamily: 'system-ui, -apple-system, "Segoe UI", Tahoma, sans-serif' }}>
        {children}
      </body>
    </html>
  )
}
