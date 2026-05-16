import { motion } from 'framer-motion'
import { FILTER_TABS } from '../../utils/constants'

export default function FilterTabs({ active, onChange }) {
  return (
    <div style={{ display: 'flex', gap: 4, padding: 4, background: '#111', borderRadius: 12, border: '1px solid rgba(255,255,255,0.06)', overflowX: 'auto', flexShrink: 0, scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}>
      {FILTER_TABS.map((tab) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          style={{
            position: 'relative',
            padding: '8px 16px',
            borderRadius: 8,
            border: 'none',
            cursor: 'pointer',
            fontSize: 13,
            fontWeight: 500,
            fontFamily: "'DM Sans', system-ui, sans-serif",
            color: active === tab ? '#E8E4DE' : '#5A5549',
            background: 'transparent',
            zIndex: 1,
            transition: 'color 0.2s',
          }}
          id={`filter-tab-${tab.toLowerCase().replace(/\s/g, '-')}`}
        >
          {active === tab && (
            <motion.div
              layoutId="filter-pill"
              style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(201,169,98,0.12)',
                border: '1px solid rgba(201,169,98,0.2)',
                borderRadius: 8,
                zIndex: -1,
              }}
              transition={{ type: 'spring', stiffness: 500, damping: 30 }}
            />
          )}
          {tab}
        </button>
      ))}
    </div>
  )
}
