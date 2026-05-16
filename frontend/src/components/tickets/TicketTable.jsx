import { useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import StatusBadge from './StatusBadge'
import PriorityBadge from './PriorityBadge'
import { relativeTime } from '../../utils/formatDate'

const rowVariants = {
  hidden: { opacity: 0, x: -10 },
  visible: { opacity: 1, x: 0 },
}

export default function TicketTable({ tickets }) {
  const nav = useNavigate()

  return (
    <div className="table-container">
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Subject</th>
            <th>Customer</th>
            <th>Status</th>
            <th>Priority</th>
            <th>Created</th>
          </tr>
        </thead>
        <motion.tbody
          initial="hidden"
          animate="visible"
          variants={{ visible: { transition: { staggerChildren: 0.04 } } }}
        >
          {tickets.map((t) => (
            <motion.tr
              key={t.ticket_id}
              variants={rowVariants}
              onClick={() => nav(`/tickets/${t.ticket_id}`)}
              style={{ cursor: 'pointer' }}
              whileHover={{ backgroundColor: 'rgba(201,169,98,0.03)' }}
            >
              <td data-label="ID" style={{ fontFamily: "'DM Sans', monospace", fontWeight: 600, color: '#C9A962', fontSize: 13 }}>
                {t.ticket_id}
              </td>
              <td data-label="Subject" style={{ color: '#E8E4DE', fontWeight: 500, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {t.subject}
              </td>
              <td data-label="Customer">
                <div style={{ fontSize: 14 }}>{t.customer_name}</div>
                <div style={{ fontSize: 12, color: '#5A5549' }}>{t.customer_email}</div>
              </td>
              <td data-label="Status"><StatusBadge status={t.status} /></td>
              <td data-label="Priority"><PriorityBadge priority={t.priority} /></td>
              <td data-label="Created" style={{ fontSize: 13, color: '#5A5549', whiteSpace: 'nowrap' }}>
                {relativeTime(t.created_at)}
              </td>
            </motion.tr>
          ))}
        </motion.tbody>
      </table>
    </div>
  )
}
