import { InboxIcon } from '@heroicons/react/24/outline'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

export default function EmptyState({ title = 'No tickets found', message = 'Create your first ticket to get started.' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px 20px',
        textAlign: 'center',
      }}
    >
      <div style={{
        width: 64,
        height: 64,
        borderRadius: 16,
        background: 'rgba(201,169,98,0.08)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
      }}>
        <InboxIcon style={{ width: 28, height: 28, color: '#C9A962' }} />
      </div>
      <h3 style={{ fontSize: 18, fontWeight: 600, marginBottom: 8, fontFamily: "'DM Sans', system-ui, sans-serif" }}>{title}</h3>
      <p style={{ fontSize: 14, color: '#5A5549', marginBottom: 24, maxWidth: 300 }}>{message}</p>
      <Link to="/create" className="btn btn-primary" id="empty-state-cta">
        Create Ticket
      </Link>
    </motion.div>
  )
}
