import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

export default function NotFound() {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      background: '#000',
      padding: 24,
    }}>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        style={{ textAlign: 'center' }}
      >
        <div style={{
          fontSize: 96,
          fontWeight: 700,
          fontFamily: "'Playfair Display', serif",
          color: '#C9A962',
          lineHeight: 1,
          marginBottom: 12,
          opacity: 0.6,
        }}>
          404
        </div>
        <h2 style={{ fontSize: 20, fontWeight: 600, marginBottom: 12, fontFamily: "'DM Sans', system-ui, sans-serif" }}>
          Page not found
        </h2>
        <p style={{ fontSize: 14, color: '#5A5549', marginBottom: 28 }}>
          The page you're looking for doesn't exist or has been moved.
        </p>
        <Link to="/" className="btn btn-primary" id="not-found-home">
          Back to Dashboard
        </Link>
      </motion.div>
    </div>
  )
}
