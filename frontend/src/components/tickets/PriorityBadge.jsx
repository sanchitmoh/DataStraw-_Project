const MAP = {
  Low: 'badge-low',
  Medium: 'badge-medium',
  High: 'badge-high',
  Urgent: 'badge-urgent',
}

export default function PriorityBadge({ priority }) {
  return <span className={`badge ${MAP[priority] || ''}`}>{priority}</span>
}
