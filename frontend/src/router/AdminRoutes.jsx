import { Routes, Route, Navigate } from 'react-router-dom'
import { AppShell } from '@/layouts/AppShell'

import DashboardPage         from '@/pages/admin/DashboardPage'
import BarangListPage        from '@/pages/admin/BarangListPage'
import BarangCreatePage      from '@/pages/admin/BarangCreatePage'
import BarangEditPage        from '@/pages/admin/BarangEditPage'
import PermintaanListPage    from '@/pages/admin/PermintaanListPage'
import PermintaanDetailPage  from '@/pages/admin/PermintaanDetailPage'
import TugasMonitoringPage   from '@/pages/admin/TugasMonitoringPage'
import StokLogPage           from '@/pages/admin/StokLogPage'
import StokMasukPage         from '@/pages/admin/StokMasukPage'
import LaporanPengeluaranPage from '@/pages/admin/LaporanPengeluaranPage'
import LaporanStokPage       from '@/pages/admin/LaporanStokPage'
import LaporanMutasiPage     from '@/pages/admin/LaporanMutasiPage'
import UsersListPage         from '@/pages/admin/UsersListPage'
import UserCreatePage        from '@/pages/admin/UserCreatePage'
import UserDetailPage        from '@/pages/admin/UserDetailPage'
import ProfilPage            from '@/pages/admin/ProfilPage'

export function AdminRoutes() {
  return (
    <AppShell>
      <Routes>
        <Route index                      element={<DashboardPage />} />
        <Route path="barang"              element={<BarangListPage />} />
        <Route path="barang/tambah"       element={<BarangCreatePage />} />
        <Route path="barang/:id/edit"     element={<BarangEditPage />} />
        <Route path="permintaan"          element={<PermintaanListPage />} />
        <Route path="permintaan/:id"      element={<PermintaanDetailPage />} />
        <Route path="tugas"               element={<TugasMonitoringPage />} />
        <Route path="stok"                element={<StokLogPage />} />
        <Route path="stok/masuk"          element={<StokMasukPage />} />
        <Route path="laporan/pengeluaran" element={<LaporanPengeluaranPage />} />
        <Route path="laporan/stok"        element={<LaporanStokPage />} />
        <Route path="laporan/mutasi"      element={<LaporanMutasiPage />} />
        <Route path="users"               element={<UsersListPage />} />
        <Route path="users/tambah"        element={<UserCreatePage />} />
        <Route path="users/:id"           element={<UserDetailPage />} />
        <Route path="profil"              element={<ProfilPage />} />
        <Route path="*"                   element={<Navigate to="/admin" replace />} />
      </Routes>
    </AppShell>
  )
}
