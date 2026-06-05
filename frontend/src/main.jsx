import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { AuthProvider } from '@/contexts/AuthContext'
import App from './App'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60 * 5,
    },
  },
})

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <App />
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 3500,
              style: {
                fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
                fontSize: '13.5px',
                fontWeight: 500,
                borderRadius: '11px',
                border: '1px solid #e4e8ee',
                boxShadow: '0 8px 24px -8px rgba(14,23,38,.18), 0 2px 6px rgba(14,23,38,.06)',
                padding: '12px 16px',
                color: '#0e1726',
                background: '#fff',
                maxWidth: '360px',
              },
              success: {
                iconTheme: { primary: '#15803d', secondary: '#fff' },
                style: { borderLeft: '3px solid #15803d' },
              },
              error: {
                iconTheme: { primary: '#c0341b', secondary: '#fff' },
                style: { borderLeft: '3px solid #c0341b' },
                duration: 5000,
              },
            }}
          />
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>
)
