import { Routes, Route, Navigate } from 'react-router-dom'
import { PublicRoute, PrivateRoute, MustChangePasswordRoute, RoleRoute } from './guards'
import LoginPage from '@/pages/auth/LoginPage'
import RegisterPage from '@/pages/auth/RegisterPage'
import GantiPasswordPage from '@/pages/auth/GantiPasswordPage'
import AkunMenungguPage from '@/pages/special/AkunMenungguPage'
import AkunDitolakPage from '@/pages/special/AkunDitolakPage'
import { useAuth } from '@/hooks/useAuth'

// Temporary stubs replaced in M3 (admin) and M7 (staff)
function AdminStub() {
  const { user, logout } = useAuth()
  return (
    <div className="p-8">
      <p className="font-semibold">Admin Dashboard — stub (M3 akan mengganti ini)</p>
      <p className="text-sm text-muted-foreground mt-1">Login sebagai: {user?.nama}</p>
      <button
        onClick={logout}
        className="mt-4 px-4 py-2 bg-destructive text-destructive-foreground rounded text-sm"
      >
        Logout
      </button>
    </div>
  )
}

function StaffStub() {
  const { user, logout } = useAuth()
  return (
    <div className="p-8">
      <p className="font-semibold">Staff Dashboard — stub (M7 akan mengganti ini)</p>
      <p className="text-sm text-muted-foreground mt-1">Login sebagai: {user?.nama}</p>
      <button
        onClick={logout}
        className="mt-4 px-4 py-2 bg-destructive text-destructive-foreground rounded text-sm"
      >
        Logout
      </button>
    </div>
  )
}

export function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

      {/* Special status pages — public (user has no tokens at this point) */}
      <Route path="/akun-menunggu" element={<AkunMenungguPage />} />
      <Route path="/akun-ditolak" element={<AkunDitolakPage />} />

      {/* Change password — requires login, both forced and voluntary */}
      <Route
        path="/ganti-password"
        element={<MustChangePasswordRoute><GantiPasswordPage /></MustChangePasswordRoute>}
      />

      {/* Admin protected routes */}
      <Route
        path="/admin/*"
        element={
          <PrivateRoute>
            <RoleRoute roles={['ADMIN']}>
              <AdminStub />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Staff protected routes */}
      <Route
        path="/staff/*"
        element={
          <PrivateRoute>
            <RoleRoute roles={['STAFF']}>
              <StaffStub />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Root redirect */}
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
