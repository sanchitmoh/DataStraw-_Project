import { useState, useEffect, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { MagnifyingGlassIcon, XMarkIcon } from '@heroicons/react/24/outline'
import { listTickets } from '../../api/tickets'
import StatusBadge from '../tickets/StatusBadge'
import PriorityBadge from '../tickets/PriorityBadge'

/**
 * Highlight matching text segments within a string.
 */
function HighlightMatch({ text, query }) {
  if (!query || !text) return <>{text}</>
  const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  const parts = text.split(regex)
  return (
    <>
      {parts.map((part, i) =>
        regex.test(part) ? (
          <mark key={i} style={{
            background: 'rgba(201,169,98,0.25)',
            color: '#C9A962',
            borderRadius: 2,
            padding: '0 1px',
          }}>{part}</mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  )
}

/**
 * Determine which field(s) matched the search query.
 */
function getMatchedFields(ticket, query) {
  if (!query) return []
  const q = query.toLowerCase()
  const fields = []
  if (ticket.ticket_id?.toLowerCase().includes(q)) fields.push('ID')
  if (ticket.subject?.toLowerCase().includes(q)) fields.push('Subject')
  if (ticket.customer_name?.toLowerCase().includes(q)) fields.push('Name')
  if (ticket.customer_email?.toLowerCase().includes(q)) fields.push('Email')
  if (ticket.description?.toLowerCase().includes(q)) fields.push('Description')
  return fields
}

export default function SearchBar({ value, onChange, placeholder = 'Search tickets...' }) {
  const navigate = useNavigate()
  const inputRef = useRef(null)
  const containerRef = useRef(null)
  const [focused, setFocused] = useState(false)
  const [suggestions, setSuggestions] = useState([])
  const [loading, setLoading] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const abortRef = useRef(null)

  // Fetch suggestions when input changes (with debounce via internal timer)
  useEffect(() => {
    if (!value || value.trim().length < 2) {
      setSuggestions([])
      setLoading(false)
      return
    }

    setLoading(true)
    setActiveIndex(-1)

    // Cancel previous in-flight request
    if (abortRef.current) abortRef.current.cancel = true

    const token = { cancel: false }
    abortRef.current = token

    const timer = setTimeout(async () => {
      try {
        const data = await listTickets({ search: value.trim(), limit: 6 })
        if (!token.cancel) {
          setSuggestions(data.data || [])
          setLoading(false)
        }
      } catch {
        if (!token.cancel) {
          setSuggestions([])
          setLoading(false)
        }
      }
    }, 250)

    return () => {
      clearTimeout(timer)
      token.cancel = true
    }
  }, [value])

  // Ctrl+K global shortcut to focus
  useEffect(() => {
    const handler = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        inputRef.current?.focus()
        inputRef.current?.select()
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Click outside to close dropdown
  useEffect(() => {
    const handler = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setFocused(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const handleSelect = useCallback((ticket) => {
    navigate(`/tickets/${ticket.ticket_id}`)
    setFocused(false)
    onChange('')
  }, [navigate, onChange])

  const handleKeyDown = (e) => {
    const count = suggestions.length
    if (!focused || count === 0) {
      if (e.key === 'Escape') {
        inputRef.current?.blur()
        setFocused(false)
      }
      return
    }

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActiveIndex((prev) => (prev + 1) % count)
        break
      case 'ArrowUp':
        e.preventDefault()
        setActiveIndex((prev) => (prev <= 0 ? count - 1 : prev - 1))
        break
      case 'Enter':
        e.preventDefault()
        if (activeIndex >= 0 && activeIndex < count) {
          handleSelect(suggestions[activeIndex])
        }
        break
      case 'Escape':
        e.preventDefault()
        setFocused(false)
        inputRef.current?.blur()
        break
    }
  }

  const showDropdown = focused && value && value.trim().length >= 2
  const totalResults = suggestions.length

  return (
    <div ref={containerRef} className="search-bar-container" style={{ position: 'relative', flex: '1 1 240px', maxWidth: 480 }}>
      {/* Icon */}
      <MagnifyingGlassIcon
        style={{
          position: 'absolute',
          left: 14,
          top: 12,
          width: 16,
          height: 16,
          color: focused ? '#C9A962' : '#5A5549',
          transition: 'color 0.2s',
          zIndex: 2,
        }}
      />

      {/* Input */}
      <input
        ref={inputRef}
        className="input"
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setFocused(true)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoComplete="off"
        style={{
          paddingLeft: 40,
          paddingRight: value ? 70 : 50,
          borderColor: focused ? 'rgba(201,169,98,0.4)' : undefined,
          boxShadow: focused ? '0 0 0 3px rgba(201,169,98,0.08)' : undefined,
        }}
        id="search-bar"
      />

      {/* Right-side indicators */}
      <div style={{
        position: 'absolute',
        right: 10,
        top: '50%',
        transform: 'translateY(-50%)',
        display: 'flex',
        alignItems: 'center',
        gap: 6,
        zIndex: 2,
      }}>
        {/* Loading spinner */}
        {loading && (
          <div style={{
            width: 14,
            height: 14,
            border: '2px solid rgba(201,169,98,0.2)',
            borderTopColor: '#C9A962',
            borderRadius: '50%',
            animation: 'spin 0.6s linear infinite',
          }} />
        )}

        {/* Clear button */}
        {value && (
          <button
            onClick={() => { onChange(''); inputRef.current?.focus() }}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              padding: 2,
              color: '#5A5549',
              display: 'flex',
              alignItems: 'center',
            }}
            tabIndex={-1}
            aria-label="Clear search"
          >
            <XMarkIcon style={{ width: 14, height: 14 }} />
          </button>
        )}

        {/* Ctrl+K hint */}
        {!value && !focused && (
          <kbd style={{
            fontSize: 10,
            padding: '2px 5px',
            borderRadius: 4,
            border: '1px solid rgba(255,255,255,0.08)',
            color: '#5A5549',
            background: 'rgba(255,255,255,0.03)',
            lineHeight: 1,
          }}>⌘K</kbd>
        )}
      </div>

      {/* Suggestions dropdown */}
      <AnimatePresence>
        {showDropdown && (
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="search-dropdown"
          >
            {/* Header */}
            <div className="search-dropdown-header">
              {loading ? (
                <span>Searching...</span>
              ) : (
                <span>{totalResults} result{totalResults !== 1 ? 's' : ''} found</span>
              )}
            </div>

            {/* Results */}
            {!loading && totalResults === 0 && (
              <div className="search-empty">
                <MagnifyingGlassIcon style={{ width: 28, height: 28, color: '#3A3832', marginBottom: 8 }} />
                <p style={{ fontSize: 13, color: '#5A5549', margin: 0 }}>No tickets match "{value}"</p>
                <p style={{ fontSize: 11, color: '#3A3832', margin: '4px 0 0' }}>Try a different keyword or ticket ID</p>
              </div>
            )}

            {totalResults > 0 && (
              <ul className="search-results-list">
                {suggestions.map((ticket, idx) => {
                  const fields = getMatchedFields(ticket, value)
                  const isActive = idx === activeIndex
                  return (
                    <li
                      key={ticket.ticket_id}
                      className={`search-result-item ${isActive ? 'active' : ''}`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onMouseDown={(e) => { e.preventDefault(); handleSelect(ticket) }}
                      role="option"
                      aria-selected={isActive}
                    >
                      <div className="search-result-top">
                        <span className="search-result-id">
                          <HighlightMatch text={ticket.ticket_id} query={value} />
                        </span>
                        <span className="search-result-subject">
                          <HighlightMatch text={ticket.subject} query={value} />
                        </span>
                        <PriorityBadge priority={ticket.priority} />
                      </div>
                      <div className="search-result-bottom">
                        <span className="search-result-customer">
                          <HighlightMatch text={ticket.customer_name} query={value} />
                          <span style={{ color: '#3A3832', margin: '0 4px' }}>·</span>
                          <HighlightMatch text={ticket.customer_email} query={value} />
                        </span>
                        <div style={{ display: 'flex', gap: 4, alignItems: 'center' }}>
                          <StatusBadge status={ticket.status} />
                          {fields.length > 0 && (
                            <span className="search-matched-field">
                              matched: {fields.join(', ')}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}

            {/* Footer hint */}
            <div className="search-dropdown-footer">
              <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
              <span><kbd>↵</kbd> open</span>
              <span><kbd>esc</kbd> close</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
