import { createContext, useContext, useState, useEffect } from 'react'
import { healthCheck } from '../api/tickets'

const HealthCheckContext = createContext(null)

/**
 * Global health check provider - runs health check once for the entire app
 * This prevents multiple components from creating separate polling intervals
 */
export function HealthCheckProvider({ children, intervalMs = 60000 }) {
  const [status, setStatus] = useState('checking')
  const [lastChecked, setLastChecked] = useState(null)

  useEffect(() => {
    let mounted = true

    const check = async () => {
      try {
        await healthCheck()
        if (mounted) {
          setStatus('healthy')
          setLastChecked(new Date())
        }
      } catch {
        if (mounted) setStatus('unhealthy')
      }
    }

    // Initial check
    check()
    
    // Poll every intervalMs (default: 60 seconds)
    const id = setInterval(check, intervalMs)
    
    return () => {
      mounted = false
      clearInterval(id)
    }
  }, [intervalMs])

  return (
    <HealthCheckContext.Provider value={{ status, lastChecked }}>
      {children}
    </HealthCheckContext.Provider>
  )
}

/**
 * Hook to access health check status from any component
 * Must be used within HealthCheckProvider
 */
export function useHealthCheck() {
  const context = useContext(HealthCheckContext)
  if (!context) {
    throw new Error('useHealthCheck must be used within HealthCheckProvider')
  }
  return context
}
