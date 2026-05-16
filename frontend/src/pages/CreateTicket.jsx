import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import toast from 'react-hot-toast'
import { createTicket } from '../api/tickets'
import { PRIORITIES } from '../utils/constants'

const LIMITS = { subject: 200, description: 5000 }

export default function CreateTicket() {
  const nav = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    customer_name: '',
    customer_email: '',
    subject: '',
    description: '',
    priority: 'Medium',
  })
  const [errors, setErrors] = useState({})

  const validate = () => {
    const e = {}
    if (!form.customer_name.trim()) e.customer_name = 'Name is required'
    if (!form.customer_email.trim()) e.customer_email = 'Email is required'
    else if (!/\S+@\S+\.\S+/.test(form.customer_email)) e.customer_email = 'Invalid email'
    if (!form.subject.trim()) e.subject = 'Subject is required'
    if (!form.description.trim()) e.description = 'Description is required'
    else if (form.description.trim().length < 10) e.description = 'At least 10 characters'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setLoading(true)
    try {
      const ticket = await createTicket(form)
      toast.success(`Ticket ${ticket.ticket_id} created`)
      nav(`/tickets/${ticket.ticket_id}`)
    } catch (err) {
      const detail = err.response?.data?.detail
      toast.error(typeof detail === 'string' ? detail : 'Failed to create ticket')
    } finally {
      setLoading(false)
    }
  }

  const set = (field, maxLen) => (e) => {
    const val = maxLen ? e.target.value.slice(0, maxLen) : e.target.value
    setForm({ ...form, [field]: val })
    if (errors[field]) setErrors({ ...errors, [field]: undefined })
  }

  const counter = (field) => {
    const len = form[field].length
    const max = LIMITS[field]
    if (!max || len === 0) return null
    const near = len > max * 0.9
    return (
      <div style={{
        textAlign: 'right', fontSize: 11, marginTop: 4,
        color: near ? '#C75050' : '#5A5549',
        transition: 'color 0.2s',
      }}>
        {len.toLocaleString()}/{max.toLocaleString()}
      </div>
    )
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto' }}>
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}>
        <h1 style={{ fontSize: 28, fontWeight: 700, marginBottom: 4 }}>New Ticket</h1>
        <p style={{ fontSize: 14, color: '#5A5549', marginBottom: 32 }}>Submit a support request</p>
      </motion.div>

      <motion.form
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        onSubmit={handleSubmit}
        className="card"
        style={{ display: 'flex', flexDirection: 'column', gap: 20 }}
      >
        {/* Customer Name */}
        <div>
          <label htmlFor="customer_name">Customer Name</label>
          <input className="input" id="customer_name" value={form.customer_name} onChange={set('customer_name')} placeholder="John Doe" />
          {errors.customer_name && <span style={{ fontSize: 12, color: '#C75050', marginTop: 4, display: 'block' }}>{errors.customer_name}</span>}
        </div>

        {/* Email */}
        <div>
          <label htmlFor="customer_email">Email</label>
          <input className="input" id="customer_email" type="email" value={form.customer_email} onChange={set('customer_email')} placeholder="john@company.com" />
          {errors.customer_email && <span style={{ fontSize: 12, color: '#C75050', marginTop: 4, display: 'block' }}>{errors.customer_email}</span>}
        </div>

        {/* Subject with counter */}
        <div>
          <label htmlFor="subject">Subject</label>
          <input className="input" id="subject" value={form.subject} onChange={set('subject', LIMITS.subject)} maxLength={LIMITS.subject} placeholder="Brief description of the issue" />
          {errors.subject && <span style={{ fontSize: 12, color: '#C75050', marginTop: 4, display: 'block' }}>{errors.subject}</span>}
          {counter('subject')}
        </div>

        {/* Priority */}
        <div>
          <label htmlFor="priority">Priority</label>
          <select className="input" id="priority" value={form.priority} onChange={set('priority')}>
            {PRIORITIES.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>

        {/* Description with counter */}
        <div>
          <label htmlFor="description">Description</label>
          <textarea className="input" id="description" value={form.description} onChange={set('description', LIMITS.description)} maxLength={LIMITS.description} placeholder="Provide details about the issue..." rows={5} />
          {errors.description && <span style={{ fontSize: 12, color: '#C75050', marginTop: 4, display: 'block' }}>{errors.description}</span>}
          {counter('description')}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end', paddingTop: 8 }}>
          <button type="button" className="btn btn-ghost" onClick={() => nav('/')} id="cancel-btn">Cancel</button>
          <motion.button
            type="submit"
            className="btn btn-primary"
            disabled={loading}
            whileTap={{ scale: 0.97 }}
            id="submit-ticket-btn"
          >
            {loading ? 'Creating...' : 'Create Ticket'}
          </motion.button>
        </div>
      </motion.form>
    </div>
  )
}
