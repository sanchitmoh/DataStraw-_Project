import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

// Response interceptor — log request IDs
client.interceptors.response.use(
  (res) => res,
  (err) => {
    const reqId = err.response?.headers?.['x-request-id']
    if (reqId) console.error(`[CRM] Request failed — X-Request-ID: ${reqId}`)
    return Promise.reject(err)
  }
)

export default client
