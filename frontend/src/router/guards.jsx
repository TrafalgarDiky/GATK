import { Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'

function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-screen bg-background">
      <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

function roleDashboard(role) {
  return role === 'ADMIN' ? '/admin' : '/staff'
}

// Public pages (login, register) — redirect to dashboard if already logged in
export function PublicRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <PageSpinner />
  if (!user) return children

  if (user.mustChangePassword) return <Navigate to="/ganti-password" replace />
  return <Navigate to={roleDashboard(user.role)} replace />
}

// Protected pages — requires login + password fresh
// BELUM_VERIFIKASI and DITOLAK users are blocked at login, so only AKTIF users reach here
export function PrivateRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <PageSpinner />
  if (!user) return <Navigate to="/login" replace />
  if (user.mustChangePassword) return <Navigate to="/ganti-password" replace />
  return children
}

// /ganti-password page — requires login; PrivateRoute enforces the redirect here
export function MustChangePasswordRoute({ children }) {
  const { user, loading } = useAuth()
  if (loading) return <PageSpinner />
  if (!user) return <Navigate to="/login" replace />
  return children
}

// Role-specific guard — must be nested inside PrivateRoute
export function RoleRoute({ roles, children }) {
  const { user } = useAuth()
  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/unauthorized" replace />
  }
  return children
}
