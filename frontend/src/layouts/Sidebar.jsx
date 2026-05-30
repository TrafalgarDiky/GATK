import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  ClipboardList,
  PackagePlus,
  Archive,
  FileText,
  TrendingDown,
  Database,
  ArrowLeftRight,
  Users,
  User,
  LogOut,
  ShoppingCart,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { cn } from '@/lib/utils'

// ----------------------------------------------------------------
// Menu definitions
// ----------------------------------------------------------------

const ADMIN_MENU = [
  { type: 'link', label: 'Dashboard',         path: '/admin',                      icon: LayoutDashboard, end: true },
  { type: 'section', label: 'Inventori' },
  { type: 'link', label: 'Data Barang',        path: '/admin/barang',               icon: Package },
  { type: 'link', label: 'Monitoring Tugas',   path: '/admin/tugas',                icon: ClipboardList },
  { type: 'link', label: 'Log Stok',           path: '/admin/stok',                 icon: Archive,        end: true },
  { type: 'link', label: 'Restock Barang',     path: '/admin/stok/masuk',           icon: PackagePlus },
  { type: 'section', label: 'Permintaan' },
  { type: 'link', label: 'Daftar Permintaan',  path: '/admin/permintaan',           icon: FileText },
  { type: 'section', label: 'Laporan' },
  { type: 'link', label: 'Pengeluaran',        path: '/admin/laporan/pengeluaran',  icon: TrendingDown },
  { type: 'link', label: 'Posisi Stok',        path: '/admin/laporan/stok',         icon: Database },
  { type: 'link', label: 'Mutasi Stok',        path: '/admin/laporan/mutasi',       icon: ArrowLeftRight },
  { type: 'section', label: 'Kelola' },
  { type: 'link', label: 'Manajemen User',     path: '/admin/users',                icon: Users },
  { type: 'link', label: 'Profil',             path: '/admin/profil',               icon: User },
]

const STAFF_MENU = [
  { type: 'link', label: 'Dashboard',       path: '/staff',               icon: LayoutDashboard, end: true },
  { type: 'link', label: 'Daftar Barang',   path: '/staff/barang',        icon: Package },
  { type: 'link', label: 'Permintaan ATK',  path: '/staff/permintaan',    icon: ShoppingCart },
  { type: 'link', label: 'Profil',          path: '/staff/profil',        icon: User },
]

// ----------------------------------------------------------------
// Sidebar component
// ----------------------------------------------------------------

export function Sidebar() {
  const { user, logout } = useAuth()
  const menu = user?.role === 'ADMIN' ? ADMIN_MENU : STAFF_MENU

  return (
    <aside className="w-60 flex flex-col bg-sidebar border-r border-sidebar-border h-screen shrink-0">
      {/* Brand */}
      <div className="h-14 flex items-center px-5 border-b border-sidebar-border shrink-0">
        <span className="font-bold text-base text-sidebar-foreground tracking-tight">GATK</span>
        <span className="ml-2 text-xs text-sidebar-foreground/50 font-normal">Gudang ATK</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {menu.map((item, i) => {
          if (item.type === 'section') {
            return (
              <p
                key={i}
                className="mt-4 mb-1 px-3 text-[10px] font-semibold text-sidebar-foreground/40 uppercase tracking-widest"
              >
                {item.label}
              </p>
            )
          }

          const Icon = item.icon
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'flex items-center gap-2.5 px-3 py-2 rounded-md text-sm mb-0.5 transition-colors',
                  isActive
                    ? 'bg-sidebar-primary text-sidebar-primary-foreground font-medium'
                    : 'text-sidebar-foreground/75 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
                )
              }
            >
              <Icon size={15} className="shrink-0" />
              {item.label}
            </NavLink>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="shrink-0 px-2 py-3 border-t border-sidebar-border">
        <button
          onClick={logout}
          className="flex items-center gap-2.5 w-full px-3 py-2 rounded-md text-sm text-sidebar-foreground/75 hover:bg-red-50 hover:text-red-600 transition-colors"
        >
          <LogOut size={15} className="shrink-0" />
          Logout
        </button>
      </div>
    </aside>
  )
}
