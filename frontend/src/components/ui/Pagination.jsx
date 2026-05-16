import { ChevronLeftIcon, ChevronRightIcon } from '@heroicons/react/24/outline'

export default function Pagination({ page, pages, total, onPageChange }) {
  if (pages <= 1) return null

  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 0' }}>
      <span style={{ fontSize: 13, color: '#5A5549' }}>
        {total} ticket{total !== 1 ? 's' : ''} total
      </span>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <button
          className="btn btn-ghost"
          onClick={() => onPageChange(page - 1)}
          disabled={page <= 1}
          style={{ padding: '6px 10px', opacity: page <= 1 ? 0.3 : 1 }}
          id="pagination-prev"
        >
          <ChevronLeftIcon style={{ width: 16, height: 16 }} />
        </button>
        <span style={{ fontSize: 13, color: '#8A8478', minWidth: 80, textAlign: 'center' }}>
          Page {page} of {pages}
        </span>
        <button
          className="btn btn-ghost"
          onClick={() => onPageChange(page + 1)}
          disabled={page >= pages}
          style={{ padding: '6px 10px', opacity: page >= pages ? 0.3 : 1 }}
          id="pagination-next"
        >
          <ChevronRightIcon style={{ width: 16, height: 16 }} />
        </button>
      </div>
    </div>
  )
}
