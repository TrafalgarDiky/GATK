import { Routes, Route, Navigate } from 'react-router-dom'
import { AppShell } from '@/layouts/AppShell'

import DashboardPage         from '@/pages/staff/DashboardPage'
import BarangListPage        from '@/pages/staff/BarangListPage'
import PermintaanListPage    from '@/pages/staff/PermintaanListPage'
import PermintaanCreatePage  from '@/pages/staff/PermintaanCreatePage'
import PermintaanDetailPage  from '@/pages/staff/PermintaanDetailPage'
import ProfilPage            from '@/pages/staff/ProfilPage'

export function StaffRoutes() {
  return (
    <AppShell>
      <Routes>
        <Route index                 element={<DashboardPage />} />
        <Route path="barang"         element={<BarangListPage />} />
        <Route path="permintaan"     element={<PermintaanListPage />} />
        <Route path="permintaan/buat" element={<PermintaanCreatePage />} />
        <Route path="permintaan/:id" element={<PermintaanDetailPage />} />
        <Route path="profil"         element={<ProfilPage />} />
        <Route path="*"              element={<Navigate to="/staff" replace />} />
      </Routes>
    </AppShell>
  )
}
