import client from './client'

export const createTicket = (data) => client.post('/api/tickets', data).then(r => r.data)

export const listTickets = (params) => client.get('/api/tickets', { params }).then(r => r.data)

export const getTicket = (id) => client.get(`/api/tickets/${id}`).then(r => r.data)

export const updateTicket = (id, data) => client.put(`/api/tickets/${id}`, data).then(r => r.data)

export const deleteTicket = (id) => client.delete(`/api/tickets/${id}`).then(r => r.data)

export const getStats = () => client.get('/api/tickets/stats/summary').then(r => r.data)

export const getAuditLogs = (params) => client.get('/api/tickets/audit/logs', { params }).then(r => r.data)

export const exportCSV = () => client.get('/api/tickets/export/csv', { responseType: 'blob' }).then(r => {
  // Ensure the blob carries the correct MIME type for CSV
  return new Blob([r.data], { type: 'text/csv;charset=utf-8' })
})

export const healthCheck = () => client.get('/health').then(r => r.data)
