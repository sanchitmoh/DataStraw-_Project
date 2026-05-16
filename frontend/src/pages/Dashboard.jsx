import { useState, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import {
  TicketIcon,
  ClockIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
} from '@heroicons/react/24/outline'
import useTickets from '../hooks/useTickets'
import useDebounce from '../hooks/useDebounce'
import { getStats, exportCSV } from '../api/tickets'
import StatsCard from '../components/ui/StatsCard'
import StatsCardSkeleton from '../components/ui/StatsCardSkeleton'
import SearchBar from '../components/ui/SearchBar'
import FilterTabs from '../components/ui/FilterTabs'
import TicketTable from '../components/tickets/TicketTable'
import Pagination from '../components/ui/Pagination'
import LoadingSkeleton from '../components/ui/LoadingSkeleton'
import EmptyState from '../components/ui/EmptyState'
import toast from 'react-hot-toast'

export default function Dashboard() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('All')
  const [page, setPage] = useState(1)
  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  const debouncedSearch = useDebounce(search)
  const { tickets, pagination, loading, error, refetch } = useTickets(debouncedSearch, status, page)

  // Fetch stats only once on mount
  const loadStats = useCallback(() => {
    setStatsLoading(true)
    getStats()
      .then(setStats)
      .catch(() => {})
      .finally(() => setStatsLoading(false))
  }, [])

  useEffect(() => { loadStats() }, [loadStats])

  // Reset page on filter/search change
  useEffect(() => { setPage(1) }, [debouncedSearch, status])

  // Manual refresh handler
  const handleRefresh = async () => {
    toast.promise(
      Promise.all([loadStats(), refetch()]),
      {
        loading: 'Refreshing...',
        success: 'Data refreshed',
        error: 'Failed to refresh',
      }
    )
  }

  const handleExportCSV = async () => {
    setExporting(true)
    try {
      const blob = await exportCSV()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `tickets_export_${new Date().toISOString().slice(0, 10)}.csv`
      a.style.display = 'none'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
      toast.success('CSV exported successfully')
    } catch (err) {
      console.error('Export error:', err)
      toast.error('Failed to export CSV')
    } finally {
      setExporting(false)
    }
  }

  const STATS = [
    { label: 'Total', value: stats?.total ?? '—', icon: TicketIcon, color: '#C9A962' },
    { label: 'Open', value: stats?.open ?? '—', icon: ClockIcon, color: '#6B8EC2' },
    { label: 'In Progress', value: stats?.in_progress ?? '—', icon: ExclamationTriangleIcon, color: '#D4965A' },
    { label: 'Closed', value: stats?.closed ?? '—', icon: CheckCircleIcon, color: '#5E9E7E' },
  ]

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto' }}>
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        style={{ marginBottom: 28, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}
      >
        <div>
          <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 4 }}>Dashboard</h1>
          <p style={{ fontSize: 14, color: '#5A5549' }}>Manage and track support tickets</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <motion.button
            className="btn btn-ghost"
            onClick={handleRefresh}
            whileTap={{ scale: 0.97 }}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            id="refresh-btn"
          >
            <ArrowPathIcon style={{ width: 16, height: 16 }} />
            Refresh
          </motion.button>
          <motion.button
            className="btn btn-ghost"
            onClick={handleExportCSV}
            disabled={exporting}
            whileTap={{ scale: 0.97 }}
            style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}
            id="export-csv-btn"
          >
            <ArrowDownTrayIcon style={{ width: 16, height: 16 }} />
            {exporting ? 'Exporting...' : 'Export CSV'}
          </motion.button>
        </div>
      </motion.div>

      {/* Stats */}
      <div
        className="grid-responsive grid-4"
        style={{ marginBottom: 28 }}
      >
        {statsLoading ? (
          // Show skeleton loading for stats
          [0, 1, 2, 3].map((i) => <StatsCardSkeleton key={i} delay={i * 0.08} />)
        ) : (
          STATS.map((s, i) => (
            <StatsCard key={s.label} {...s} delay={i * 0.08} />
          ))
        )}
      </div>

      {/* Toolbar */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex-responsive"
        style={{ marginBottom: 20 }}
      >
        <SearchBar value={search} onChange={setSearch} />
        <FilterTabs active={status} onChange={setStatus} />
      </motion.div>

      {/* Table */}
      {loading ? (
        <div className="table-container">
          <LoadingSkeleton rows={6} />
        </div>
      ) : error ? (
        <div className="card" style={{ textAlign: 'center', padding: 40 }}>
          <p style={{ color: '#C75050' }}>{error}</p>
        </div>
      ) : tickets.length === 0 ? (
        <EmptyState
          title={search || status !== 'All' ? 'No matching tickets' : 'No tickets yet'}
          message={search || status !== 'All' ? 'Try adjusting your search or filters.' : 'Create your first ticket to get started.'}
        />
      ) : (
        <>
          <TicketTable tickets={tickets} />
          <Pagination
            page={pagination.page}
            pages={pagination.pages}
            total={pagination.total}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  )
}
