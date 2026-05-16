import { motion } from 'framer-motion'

export default function TicketDetailSkeleton() {
  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {/* Back button skeleton */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        style={{ marginBottom: 24 }}
      >
        <div className="skeleton" style={{ height: 16, width: 140, marginBottom: 16 }} />
        
        {/* Header skeleton */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div className="skeleton" style={{ height: 28, width: 120 }} />
              <div className="skeleton" style={{ height: 16, width: 16, borderRadius: '50%' }} />
            </div>
            <div className="skeleton" style={{ height: 16, width: '80%' }} />
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <div className="skeleton" style={{ height: 28, width: 80, borderRadius: 100 }} />
            <div className="skeleton" style={{ height: 28, width: 70, borderRadius: 100 }} />
          </div>
        </div>
      </motion.div>

      {/* Info card skeleton */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card"
        style={{ marginBottom: 20 }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 20 }}>
          <div>
            <div className="skeleton" style={{ height: 12, width: 80, marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 16, width: '90%', marginBottom: 4 }} />
            <div className="skeleton" style={{ height: 14, width: '70%' }} />
          </div>
          <div>
            <div className="skeleton" style={{ height: 12, width: 60, marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 16, width: '80%', marginBottom: 4 }} />
            <div className="skeleton" style={{ height: 14, width: '60%' }} />
          </div>
        </div>
        <div style={{ marginTop: 20 }}>
          <div className="skeleton" style={{ height: 12, width: 90, marginBottom: 8 }} />
          <div className="skeleton" style={{ height: 14, width: '100%', marginBottom: 4 }} />
          <div className="skeleton" style={{ height: 14, width: '95%', marginBottom: 4 }} />
          <div className="skeleton" style={{ height: 14, width: '85%' }} />
        </div>
      </motion.div>

      {/* Actions card skeleton */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="card"
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 16 }}
      >
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <div className="skeleton" style={{ height: 38, width: 180 }} />
          <div className="skeleton" style={{ height: 38, width: 160 }} />
        </div>
        <div className="skeleton" style={{ height: 38, width: 100 }} />
      </motion.div>

      {/* Notes card skeleton */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card"
      >
        <div className="skeleton" style={{ height: 20, width: 120, marginBottom: 24 }} />
        
        {/* Add note form skeleton */}
        <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
          <div className="skeleton" style={{ height: 40, flex: 1 }} />
          <div className="skeleton" style={{ height: 40, width: 40 }} />
        </div>

        {/* Notes list skeleton */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              style={{
                padding: '14px 0',
                borderBottom: i < 3 ? '1px solid rgba(255,255,255,0.05)' : 'none',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                <div className="skeleton" style={{ height: 14, width: 100 }} />
                <div className="skeleton" style={{ height: 12, width: 80 }} />
              </div>
              <div className="skeleton" style={{ height: 14, width: '90%', marginBottom: 4 }} />
              <div className="skeleton" style={{ height: 14, width: '75%' }} />
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  )
}
