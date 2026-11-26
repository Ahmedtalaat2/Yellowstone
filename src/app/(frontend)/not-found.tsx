import Link from 'next/link'
import { Shell } from '@/components/site/Shell'

export default function NotFound() {
  return (
    <Shell>
      <div className="container" style={{ padding: '120px 0', textAlign: 'center' }}>
        <div className="latin" style={{ fontSize: 90, color: 'var(--gold)', lineHeight: 1 }}>404</div>
        <h1 className="h2" style={{ margin: '12px 0' }}>الصفحة غير موجودة</h1>
        <p className="muted" style={{ marginBottom: 24 }}>ربما تم نقل الصفحة أو حذفها.</p>
        <Link href="/projects" className="btn btn-dark">تصفّح المشاريع</Link>
      </div>
    </Shell>
  )
}
