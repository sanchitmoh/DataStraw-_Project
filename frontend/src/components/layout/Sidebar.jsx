import { NavLink, useLocation } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useState } from 'react'
import {
  Squares2X2Icon,
  PlusCircleIcon,
  TicketIcon,
  ShieldCheckIcon,
  Bars3Icon,
  XMarkIcon,
} from '@heroicons/react/24/outline'
import useHealthCheck from '../../hooks/useHealthCheck'

const NAV = [
  { to: '/', icon: Squares2X2Icon, label: 'Dashboard' },
  { to: '/create', icon: PlusCircleIcon, label: 'New Ticket' },
  { to: '/audit', icon: ShieldCheckIcon, label: 'Audit Trail' },
]

export default function Sidebar() {
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const { status: apiStatus } = useHealthCheck()

  const statusColor = apiStatus === 'healthy' ? '#5E9E7E' : apiStatus === 'unhealthy' ? '#C75050' : '#D4965A'
  const statusLabel = apiStatus === 'healthy' ? 'API Connected' : apiStatus === 'unhealthy' ? 'API Offline' : 'Checking...'

  const navContent = (
    <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {NAV.map((item) => {
        const active = location.pathname === item.to
        return (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setOpen(false)}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              padding: '10px 16px',
              borderRadius: 10,
              fontSize: 14,
              fontWeight: 500,
              textDecoration: 'none',
              color: active ? '#C9A962' : '#8A8478',
              background: active ? 'rgba(201,169,98,0.08)' : 'transparent',
              transition: 'all 0.2s ease',
            }}
          >
            <item.icon style={{ width: 20, height: 20 }} />
            {item.label}
            {active && (
              <motion.div
                layoutId="sidebar-indicator"
                style={{
                  position: 'absolute',
                  left: 0,
                  width: 3,
                  height: 24,
                  borderRadius: '0 4px 4px 0',
                  background: '#C9A962',
                }}
                transition={{ type: 'spring', stiffness: 500, damping: 30 }}
              />
            )}
          </NavLink>
        )
      })}

      {/* Keyboard hints */}
      <div style={{ marginTop: 20, padding: '0 16px' }}>
        <div style={{ fontSize: 11, color: '#3A3832', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8 }}>Shortcuts</div>
        {[
          { keys: 'Ctrl+K', desc: 'Search' },
          { keys: 'Ctrl+N', desc: 'New Ticket' },
          { keys: 'Esc', desc: 'Close' },
        ].map(s => (
          <div key={s.keys} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: 11, color: '#5A5549' }}>
            <span>{s.desc}</span>
            <kbd>{s.keys}</kbd>
          </div>
        ))}
      </div>
    </nav>
  )

  const branding = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '0 12px', marginBottom: 32 }}>
      <TicketIcon style={{ width: 24, height: 24, color: '#C9A962' }} />
      <span style={{ fontSize: 18, fontWeight: 700, fontFamily: "'Playfair Display', serif", color: '#E8E4DE' }}>
        Datastraw
      </span>
    </div>
  )

  const healthBadge = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', fontSize: 12, color: '#5A5549' }}>
      <div style={{
        width: 7, height: 7, borderRadius: '50%', background: statusColor,
        boxShadow: `0 0 6px ${statusColor}60`,
        animation: apiStatus === 'checking' ? 'pulse 1.5s infinite' : 'none',
      }} />
      <span>{statusLabel}</span>
    </div>
  )

  return (
    <>
      {/* Mobile hamburger — only shows below 768px */}
      <button
        onClick={() => setOpen(true)}
        className="sidebar-hamburger"
        aria-label="Open navigation"
      >
        <Bars3Icon style={{ width: 20, height: 20 }} />
      </button>

      {/* Desktop sidebar — only shows above 768px */}
      <aside className="sidebar-desktop">
        {branding}
        {navContent}
        <div style={{ marginTop: 'auto' }}>
          {healthBadge}
          <div style={{ padding: '4px 16px', fontSize: 11, color: '#3A3832' }}>
            Support CRM v1.1
          </div>
        </div>
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(0,0,0,0.7)',
                zIndex: 50,
                backdropFilter: 'blur(4px)',
              }}
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                bottom: 0,
                width: 260,
                background: '#000',
                borderRight: '1px solid rgba(255,255,255,0.06)',
                padding: '24px 12px',
                zIndex: 55,
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 12px', marginBottom: 32 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <TicketIcon style={{ width: 24, height: 24, color: '#C9A962' }} />
                  <span style={{ fontSize: 18, fontWeight: 700, fontFamily: "'Playfair Display', serif", color: '#E8E4DE' }}>
                    Datastraw
                  </span>
                </div>
                <button onClick={() => setOpen(false)} style={{ background: 'none', border: 'none', color: '#8A8478', cursor: 'pointer' }}>
                  <XMarkIcon style={{ width: 20, height: 20 }} />
                </button>
              </div>
              {navContent}
              <div style={{ marginTop: 'auto' }}>
                {healthBadge}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  )
}
