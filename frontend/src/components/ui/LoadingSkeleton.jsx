export default function LoadingSkeleton({ rows = 5 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Header skeleton */}
      <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr 1fr 100px 100px 100px', gap: 16, padding: '12px 16px' }}>
        {[80, '100%', '60%', 80, 70, 80].map((w, i) => (
          <div key={i} className="skeleton" style={{ height: 12, width: typeof w === 'number' ? w : w }} />
        ))}
      </div>
      {/* Row skeletons */}
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          style={{
            display: 'grid',
            gridTemplateColumns: '100px 1fr 1fr 100px 100px 100px',
            gap: 16,
            padding: '16px 16px',
            borderTop: '1px solid rgba(255,255,255,0.04)',
            animationDelay: `${i * 0.08}s`,
          }}
        >
          <div className="skeleton" style={{ height: 14, width: 70 }} />
          <div className="skeleton" style={{ height: 14, width: `${70 + Math.random() * 30}%` }} />
          <div className="skeleton" style={{ height: 14, width: `${50 + Math.random() * 30}%` }} />
          <div className="skeleton" style={{ height: 24, width: 70, borderRadius: 100 }} />
          <div className="skeleton" style={{ height: 24, width: 60, borderRadius: 100 }} />
          <div className="skeleton" style={{ height: 14, width: 80 }} />
        </div>
      ))}
    </div>
  )
}
