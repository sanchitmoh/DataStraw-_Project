import { useState, useEffect, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ShieldCheckIcon,
  FunnelIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline'
import { getAuditLogs } from '../api/tickets'
import { relativeTime, fullDate } from '../utils/formatDate'
import useDebounce from '../hooks/useDebounce'
import Pagination from '../components/ui/Pagination'
import LoadingSkeleton from '../components/ui/LoadingSkeleton'

const ACTION_META = {
  CREATED:        { color: '#5E9E7E', bg: 'rgba(94,158,126,0.12)', label: 'Created' },
  STATUS_CHANGED: { color: '#6B8EC2', bg: 'rgba(107,142,194,0.12)', label: 'Status Changed' },
  PRIORITY_CHANGED: { color: '#D4965A', bg: 'rgba(212,150,90,0.12)', label: 'Priority Changed' },
  NOTE_ADDED:     { color: '#C9A962', bg: 'rgba(201,169,98,0.12)', label: 'Note Added' },
  DELETED:        { color: '#C75050', bg: 'rgba(199,80,80,0.12)', label: 'Deleted' },
}

export default function AuditTrail() {
  const [logs, setLogs] = useState([])
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 })
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(1)
  const [filterTicket, setFilterTicket] = useState('')

  // Debounce the filter input to reduce API calls
  const debouncedFilter = useDebounce(filterTicket, 500)

  const fetchLogs = useCallback(async () => {
    setLoading(true)
    try {
      const params = { page, limit: 30 }
      if (debouncedFilter.trim()) params.ticket_id = debouncedFilter.trim()
      const res = await getAuditLogs(params)
      setLogs(res.data)
      setPagination(res.pagination)
    } catch {
      setLogs([])
    } finally {
      setLoading(false)
    }
  }, [page, debouncedFilter])

  useEffect(() => { fetchLogs() }, [fetchLogs])
  useEffect(() => { setPage(1) }, [debouncedFilter])

  return (
    <div style={{ maxWidth: 900, margin: '0 auto' }}>
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <ShieldCheckIcon style={{ width: 28, height: 28, color: '#C9A962' }} />
          <h1 style={{ fontSize: 28, fontWeight: 700 }}>Audit Trail</h1>
        </div>
        <p style={{ fontSize: 14, color: '#5A5549' }}>
          Complete history of all ticket actions · {pagination.total} events
        </p>
      </motion.div>

      {/* Filter bar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.1 }}
        className="card"
        style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20, padding: '12px 16px', flexWrap: 'wrap' }}
      >
        <FunnelIcon style={{ width: 18, height: 18, color: '#5A5549', flexShrink: 0 }} />
        <input
          className="input"
          placeholder="Filter by ticket ID (e.g., TKT-0001)"
          value={filterTicket}
          onChange={(e) => setFilterTicket(e.target.value)}
          style={{ margin: 0, flex: 1 }}
          id="audit-filter"
        />
        <button
          className="btn btn-ghost"
          onClick={fetchLogs}
          style={{ flexShrink: 0, padding: '8px 12px' }}
          id="audit-refresh"
        >
          <ArrowPathIcon style={{ width: 16, height: 16 }} />
        </button>
      </motion.div>

      {/* Timeline */}
      {loading ? (
        <div className="card">
          <LoadingSkeleton rows={8} />
        </div>
      ) : logs.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 60 }}>
          <ShieldCheckIcon style={{ width: 40, height: 40, color: '#3A3832', margin: '0 auto 12px' }} />
          <p style={{ color: '#5A5549', fontSize: 14 }}>No audit events found</p>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          <div style={{ position: 'relative', paddingLeft: 28 }}>
            {/* Vertical line */}
            <div style={{
              position: 'absolute', left: 8, top: 6, bottom: 6, width: 2,
              background: 'rgba(201,169,98,0.15)', borderRadius: 2,
            }} />

            <AnimatePresence>
              {logs.map((log, i) => {
                const meta = ACTION_META[log.action] || ACTION_META.CREATED
                return (
                  <motion.div
                    key={log.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.03 }}
                    style={{
                      position: 'relative',
                      marginBottom: 4,
                      padding: '14px 16px',
                      borderRadius: 10,
                      background: '#080808',
                      border: '1px solid rgba(255,255,255,0.04)',
                    }}
                  >
                    {/* Dot */}
                    <div style={{
                      position: 'absolute', left: -23, top: 20, width: 10, height: 10,
                      borderRadius: '50%', background: meta.color,
                      boxShadow: `0 0 8px ${meta.color}40`,
                    }} />

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 8 }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                          <span style={{
                            fontSize: 11, fontWeight: 600, padding: '3px 10px', borderRadius: 6,
                            background: meta.bg, color: meta.color, textTransform: 'uppercase', letterSpacing: 0.5,
                          }}>
                            {meta.label}
                          </span>
                          <span style={{ fontSize: 13, fontWeight: 600, color: '#C9A962' }}>
                            {log.ticket_id}
                          </span>
                        </div>

                        {/* Details */}
                        {log.action === 'STATUS_CHANGED' && (
                          <p style={{ fontSize: 13, color: '#8A8478' }}>
                            <span style={{ color: '#5A5549' }}>{log.old_value}</span>
                            <span style={{ margin: '0 8px', color: '#3A3832' }}>→</span>
                            <span style={{ color: '#E8E4DE', fontWeight: 500 }}>{log.new_value}</span>
                          </p>
                        )}
                        {log.action === 'PRIORITY_CHANGED' && (
                          <p style={{ fontSize: 13, color: '#8A8478' }}>
                            <span style={{ color: '#5A5549' }}>{log.old_value}</span>
                            <span style={{ margin: '0 8px', color: '#3A3832' }}>→</span>
                            <span style={{ color: '#E8E4DE', fontWeight: 500 }}>{log.new_value}</span>
                          </p>
                        )}
                        {log.action === 'NOTE_ADDED' && log.new_value && (
                          <p style={{ fontSize: 13, color: '#8A8478', maxWidth: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            "{log.new_value}"
                          </p>
                        )}
                      </div>

                      <div style={{ textAlign: 'right', flexShrink: 0 }}>
                        <div style={{ fontSize: 12, color: '#5A5549' }}>{relativeTime(log.created_at)}</div>
                        <div style={{ fontSize: 11, color: '#3A3832', marginTop: 2 }}>{log.performed_by}</div>
                      </div>
                    </div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>

          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </motion.div>
      )}
    </div>
  )
}
