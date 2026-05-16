import { useState, useEffect, useRef } from 'react'
import { healthCheck } from '../api/tickets'

/**
 * Polls /health every 30s and returns { status, lastChecked }.
 * Also provides auto-refresh trigger for dashboard data.
 */
export default function useHealthCheck(intervalMs = 30000) {
  const [status, setStatus] = useState('checking')
  const [lastChecked, setLastChecked] = useState(null)
  const [tick, setTick] = useState(0) // auto-refresh counter

  useEffect(() => {
    let mounted = true

    const check = async () => {
      try {
        await healthCheck()
        if (mounted) {
          setStatus('healthy')
          setLastChecked(new Date())
          setTick((t) => t + 1)
        }
      } catch {
        if (mounted) setStatus('unhealthy')
      }
    }

    check()
    const id = setInterval(check, intervalMs)
    return () => { mounted = false; clearInterval(id) }
  }, [intervalMs])

  return { status, lastChecked, tick }
}
