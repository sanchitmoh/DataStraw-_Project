import { useState, useEffect, useCallback } from 'react'
import { listTickets } from '../api/tickets'

export default function useTickets(search, status, page, limit = 20) {
  const [tickets, setTickets] = useState([])
  const [pagination, setPagination] = useState({ total: 0, pages: 0, page: 1, limit: 20 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = { page, limit }
      if (search) params.search = search
      if (status && status !== 'All') params.status = status
      const data = await listTickets(params)
      setTickets(data.data || [])
      setPagination(data.pagination || { total: 0, pages: 0, page, limit })
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to load tickets')
      setTickets([])
    } finally {
      setLoading(false)
    }
  }, [search, status, page, limit])

  useEffect(() => { fetch() }, [fetch])

  return { tickets, pagination, loading, error, refetch: fetch }
}
