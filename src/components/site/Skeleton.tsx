/** Grey placeholder cards in the same size as the real ones, shown while results load (nothing jumps when they arrive). */
export function CardsSkeleton({ count = 6, label }: { count?: number; label?: string }) {
  return (
    <div aria-busy="true" aria-label={label}>
      <div className="list-top"><span className="sk sk-line" style={{ width: 120 }} /></div>
      <div className="grid">
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className="card sk-card" aria-hidden="true">
            <div className="card-media sk" />
            <div className="sk-body">
              <span className="sk sk-line" style={{ width: '70%', height: 18 }} />
              <span className="sk sk-line" style={{ width: '45%' }} />
              <span className="sk sk-line" style={{ width: '55%' }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
