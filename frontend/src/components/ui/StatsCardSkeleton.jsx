import { motion } from 'framer-motion'

export default function StatsCardSkeleton({ delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="card"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '20px 24px',
      }}
    >
      <div style={{ flex: 1 }}>
        <div className="skeleton" style={{ height: 12, width: 60, marginBottom: 8 }} />
        <div className="skeleton" style={{ height: 32, width: 40 }} />
      </div>
      <div className="skeleton" style={{ height: 40, width: 40, borderRadius: 10 }} />
    </motion.div>
  )
}
