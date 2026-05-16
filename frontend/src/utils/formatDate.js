import { formatDistanceToNow, format } from 'date-fns'

export function relativeTime(dateStr) {
  if (!dateStr) return '—'
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true })
  } catch {
    return dateStr
  }
}

export function fullDate(dateStr) {
  if (!dateStr) return '—'
  try {
    return format(new Date(dateStr), 'MMM d, yyyy · h:mm a')
  } catch {
    return dateStr
  }
}
