import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import AppShell from './components/layout/AppShell'
import Dashboard from './pages/Dashboard'
import CreateTicket from './pages/CreateTicket'
import TicketDetail from './pages/TicketDetail'
import AuditTrail from './pages/AuditTrail'
import NotFound from './pages/NotFound'
import useKeyboardShortcuts from './hooks/useKeyboardShortcuts'

function AppInner() {
  useKeyboardShortcuts()
  return (
    <Routes>
      {/* App routes — wrapped in sidebar layout */}
      <Route element={<AppShell />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/create" element={<CreateTicket />} />
        <Route path="/tickets/:id" element={<TicketDetail />} />
        <Route path="/audit" element={<AuditTrail />} />
      </Route>
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            background: '#1a1a1a',
            color: '#E8E4DE',
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            fontSize: '14px',
            fontFamily: "'DM Sans', system-ui, sans-serif",
          },
          success: { iconTheme: { primary: '#5E9E7E', secondary: '#000' } },
          error: { iconTheme: { primary: '#C75050', secondary: '#000' } },
        }}
      />
      <AppInner />
    </BrowserRouter>
  )
}
