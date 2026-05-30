import { Routes, Route, Navigate } from 'react-router-dom'
import { PublicRoute, PrivateRoute, MustChangePasswordRoute, RoleRoute } from './guards'
import { AdminRoutes } from './AdminRoutes'
import { StaffRoutes } from './StaffRoutes'
import LoginPage          from '@/pages/auth/LoginPage'
import RegisterPage       from '@/pages/auth/RegisterPage'
import GantiPasswordPage  from '@/pages/auth/GantiPasswordPage'
import AkunMenungguPage   from '@/pages/special/AkunMenungguPage'
import AkunDitolakPage    from '@/pages/special/AkunDitolakPage'

export function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login"    element={<PublicRoute><LoginPage /></PublicRoute>} />
      <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />

      {/* Special status pages — public (no tokens at this point) */}
      <Route path="/akun-menunggu" element={<AkunMenungguPage />} />
      <Route path="/akun-ditolak"  element={<AkunDitolakPage />} />

      {/* Change password */}
      <Route
        path="/ganti-password"
        element={<MustChangePasswordRoute><GantiPasswordPage /></MustChangePasswordRoute>}
      />

      {/* Admin — protected + role-gated */}
      <Route
        path="/admin/*"
        element={
          <PrivateRoute>
            <RoleRoute roles={['ADMIN']}>
              <AdminRoutes />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Staff — protected + role-gated */}
      <Route
        path="/staff/*"
        element={
          <PrivateRoute>
            <RoleRoute roles={['STAFF']}>
              <StaffRoutes />
            </RoleRoute>
          </PrivateRoute>
        }
      />

      {/* Root + fallback */}
      <Route path="/"  element={<Navigate to="/login" replace />} />
      <Route path="*"  element={<Navigate to="/login" replace />} />
    </Routes>
  )
}
