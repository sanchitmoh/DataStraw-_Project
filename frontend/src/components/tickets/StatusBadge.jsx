const MAP = {
  Open: 'badge-open',
  'In Progress': 'badge-in-progress',
  Closed: 'badge-closed',
}

const DOTS = {
  Open: '#6B8EC2',
  'In Progress': '#D4965A',
  Closed: '#5E9E7E',
}

export default function StatusBadge({ status }) {
  return (
    <span className={`badge ${MAP[status] || ''}`}>
      <span style={{ width: 6, height: 6, borderRadius: '50%', background: DOTS[status] || '#8A8478' }} />
      {status}
    </span>
  )
}
