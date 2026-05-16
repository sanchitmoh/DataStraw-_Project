import { useState, useEffect, useCallback } from 'react'
import { getTicket } from '../api/tickets'

export default function useTicket(ticketId) {
  const [ticket, setTicket] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetch = useCallback(async () => {
    if (!ticketId) return
    setLoading(true)
    setError(null)
    try {
      const data = await getTicket(ticketId)
      setTicket(data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Failed to load ticket')
    } finally {
      setLoading(false)
    }
  }, [ticketId])

  useEffect(() => { fetch() }, [fetch])

  return { ticket, loading, error, refetch: fetch }
}
