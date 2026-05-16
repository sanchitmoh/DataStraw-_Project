import { useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import toast from 'react-hot-toast'
import {
  ArrowLeftIcon,
  ClipboardDocumentIcon,
  TrashIcon,
  PaperAirplaneIcon,
} from '@heroicons/react/24/outline'
import useTicket from '../hooks/useTicket'
import { updateTicket, deleteTicket } from '../api/tickets'
import StatusBadge from '../components/tickets/StatusBadge'
import PriorityBadge from '../components/tickets/PriorityBadge'
import TicketDetailSkeleton from '../components/ui/TicketDetailSkeleton'
import { STATUSES, PRIORITIES } from '../utils/constants'
import { relativeTime, fullDate } from '../utils/formatDate'

const NOTE_MAX = 5000

export default function TicketDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { ticket, loading, error, refetch } = useTicket(id)
  const [noteText, setNoteText] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const deleteTimerRef = useRef(null)

  const handleStatusChange = async (newStatus) => {
    // Optimistic update (UI-3)
    const prev = ticket.status
    ticket.status = newStatus
    try {
      await updateTicket(id, { status: newStatus })
      toast.success(`Status updated to ${newStatus}`)
      refetch()
    } catch (err) {
      ticket.status = prev // revert
      toast.error(err.response?.data?.detail || 'Invalid status transition')
    }
  }

  const handlePriorityChange = async (newPriority) => {
    try {
      await updateTicket(id, { priority: newPriority })
      toast.success(`Priority updated to ${newPriority}`)
      refetch()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to update priority')
    }
  }

  const handleAddNote = async (e) => {
    e.preventDefault()
    if (!noteText.trim()) return
    setSubmitting(true)
    try {
      await updateTicket(id, { note_text: noteText })
      toast.success('Note added')
      setNoteText('')
      refetch()
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Failed to add note')
    } finally {
      setSubmitting(false)
    }
  }

  // UI-5: Undo delete toast instead of confirm()
  const handleDelete = () => {
    const toastId = toast(
      (t) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span>Deleting {id}...</span>
          <button
            onClick={() => {
              clearTimeout(deleteTimerRef.current)
              toast.dismiss(t.id)
              toast.success('Delete cancelled')
            }}
            style={{
              background: 'rgba(201,169,98,0.15)',
              color: '#C9A962',
              border: '1px solid rgba(201,169,98,0.3)',
              borderRadius: 6,
              padding: '4px 12px',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
              fontFamily: "'DM Sans', system-ui",
            }}
          >
            Undo
          </button>
        </div>
      ),
      { duration: 5000, icon: '🗑️' }
    )

    deleteTimerRef.current = setTimeout(async () => {
      try {
        await deleteTicket(id)
        toast.dismiss(toastId)
        toast.success('Ticket deleted')
        nav('/')
      } catch (err) {
        toast.dismiss(toastId)
        toast.error(err.response?.data?.detail || 'Failed to delete')
      }
    }, 4500)
  }

  const copyId = () => {
    navigator.clipboard.writeText(id)
    toast.success('Ticket ID copied')
  }

  if (loading) {
    return <TicketDetailSkeleton />
  }

  if (error) {
    return (
      <div style={{ maxWidth: 800, margin: '0 auto', textAlign: 'center', padding: 60 }}>
        <h2 style={{ color: '#C75050', marginBottom: 12 }}>Ticket Not Found</h2>
        <p style={{ color: '#5A5549', marginBottom: 24 }}>{error}</p>
        <button className="btn btn-ghost" onClick={() => nav('/')}>Back to Dashboard</button>
      </div>
    )
  }

  if (!ticket) return null

  const noteLen = noteText.length
  const nearLimit = noteLen > NOTE_MAX * 0.9

  return (
    <div style={{ maxWidth: 800, margin: '0 auto' }}>
      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 24 }}>
        <button
          onClick={() => nav('/')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: '#8A8478', cursor: 'pointer', fontSize: 14, marginBottom: 16, fontFamily: "'DM Sans', system-ui, sans-serif" }}
          id="back-btn"
        >
          <ArrowLeftIcon style={{ width: 16, height: 16 }} /> Back to Dashboard
        </button>

        <div className="flex-responsive" style={{ justifyContent: 'space-between' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
              <h1 style={{ fontSize: 24, fontWeight: 700 }}>{ticket.ticket_id}</h1>
              <button
                onClick={copyId}
                style={{ background: 'none', border: 'none', color: '#5A5549', cursor: 'pointer', padding: 4 }}
                title="Copy ticket ID"
                id="copy-id-btn"
              >
                <ClipboardDocumentIcon style={{ width: 16, height: 16 }} />
              </button>
            </div>
            <p style={{ fontSize: 14, color: '#5A5549' }}>{ticket.subject}</p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
          </div>
        </div>
      </motion.div>

      {/* Info Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card"
        style={{ marginBottom: 20 }}
      >
        <div className="grid-2-col">
          <div>
            <label>Customer</label>
            <div style={{ fontSize: 15, fontWeight: 500, color: '#E8E4DE' }}>{ticket.customer_name}</div>
            <div style={{ fontSize: 13, color: '#5A5549' }}>{ticket.customer_email}</div>
          </div>
          <div>
            <label>Created</label>
            <div style={{ fontSize: 14, color: '#E8E4DE' }}>{fullDate(ticket.created_at)}</div>
            <div style={{ fontSize: 12, color: '#5A5549' }}>{relativeTime(ticket.created_at)}</div>
          </div>
          <div style={{ gridColumn: '1 / -1' }}>
            <label>Description</label>
            <div style={{ fontSize: 14, color: '#8A8478', lineHeight: 1.7 }}>{ticket.description}</div>
          </div>
        </div>
      </motion.div>

      {/* Actions — Status + Priority (ARCH-4) + Delete */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="card flex-responsive"
        style={{ justifyContent: 'space-between', marginBottom: 20 }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label style={{ margin: 0, whiteSpace: 'nowrap' }}>Status</label>
            <select
              className="input"
              value={ticket.status}
              onChange={(e) => handleStatusChange(e.target.value)}
              style={{ width: 'auto', minWidth: 150 }}
              id="status-select"
            >
              {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <label style={{ margin: 0, whiteSpace: 'nowrap' }}>Priority</label>
            <select
              className="input"
              value={ticket.priority}
              onChange={(e) => handlePriorityChange(e.target.value)}
              style={{ width: 'auto', minWidth: 130 }}
              id="priority-select"
            >
              {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </div>
        </div>
        <button className="btn btn-danger" onClick={handleDelete} id="delete-btn">
          <TrashIcon style={{ width: 16, height: 16 }} /> Delete
        </button>
      </motion.div>

      {/* Notes Timeline */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card"
      >
        <h3 style={{ fontSize: 16, fontWeight: 600, marginBottom: 20, fontFamily: "'DM Sans', system-ui, sans-serif" }}>
          Notes ({ticket.notes?.length || 0})
        </h3>

        {/* Add note form with character counter (UI-4) */}
        <form onSubmit={handleAddNote} style={{ marginBottom: 24 }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              className="input"
              value={noteText}
              onChange={(e) => setNoteText(e.target.value.slice(0, NOTE_MAX))}
              placeholder="Add a note..."
              maxLength={NOTE_MAX}
              id="note-input"
            />
            <motion.button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || !noteText.trim()}
              whileTap={{ scale: 0.97 }}
              style={{ flexShrink: 0 }}
              id="add-note-btn"
            >
              <PaperAirplaneIcon style={{ width: 16, height: 16 }} />
            </motion.button>
          </div>
          {noteText.length > 0 && (
            <div style={{
              display: 'flex', justifyContent: 'flex-end', marginTop: 4,
              fontSize: 11, color: nearLimit ? '#C75050' : '#5A5549',
              transition: 'color 0.2s',
            }}>
              {noteLen.toLocaleString()}/{NOTE_MAX.toLocaleString()}
            </div>
          )}
        </form>

        {/* Notes list */}
        <AnimatePresence>
          {ticket.notes?.length > 0 ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
              {ticket.notes.map((note, i) => (
                <motion.div
                  key={note.id || i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.05 }}
                  style={{
                    padding: '14px 0',
                    borderBottom: i < ticket.notes.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#C9A962' }}>{note.author}</span>
                    <span style={{ fontSize: 12, color: '#5A5549' }}>{relativeTime(note.created_at)}</span>
                  </div>
                  <p style={{ fontSize: 14, color: '#8A8478', lineHeight: 1.6 }}>{note.note_text}</p>
                </motion.div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 14, color: '#5A5549', textAlign: 'center', padding: 20 }}>
              No notes yet. Add one above.
            </p>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
