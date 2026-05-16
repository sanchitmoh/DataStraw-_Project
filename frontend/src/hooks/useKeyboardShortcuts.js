import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

/**
 * Global keyboard shortcuts:
 * - Ctrl+K / Cmd+K → focus search bar
 * - Ctrl+N / Cmd+N → new ticket
 * - Escape → blur active element (close focus)
 */
export default function useKeyboardShortcuts() {
  const nav = useNavigate()

  useEffect(() => {
    const handler = (e) => {
      const isMod = e.ctrlKey || e.metaKey

      // Ctrl+K → focus search
      if (isMod && e.key === 'k') {
        e.preventDefault()
        const searchInput = document.getElementById('search-bar')
        if (searchInput) searchInput.focus()
      }

      // Ctrl+N → new ticket
      if (isMod && e.key === 'n') {
        e.preventDefault()
        nav('/create')
      }

      // Escape → blur
      if (e.key === 'Escape') {
        document.activeElement?.blur()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [nav])
}
