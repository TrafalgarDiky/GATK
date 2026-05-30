import { LogOut } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { useAuth } from '@/hooks/useAuth'

const ROLE_LABEL = { ADMIN: 'Admin', STAFF: 'Staff' }

/**
 * AppShell — root layout for all authenticated pages.
 * Sidebar (fixed) + TopBar + scrollable main content.
 */
export function AppShell({ children }) {
  const { user, logout } = useAuth()

  return (
    <div className="flex h-screen bg-background overflow-hidden">
      <Sidebar />

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        {/* TopBar */}
        <header className="h-14 shrink-0 border-b border-border bg-card flex items-center justify-between px-6">
          <span className="text-sm font-medium text-muted-foreground">
            Sistem Informasi Gudang ATK
          </span>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-sm font-medium text-foreground leading-none">{user?.nama}</p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {ROLE_LABEL[user?.role] ?? user?.role} · {user?.divisi}
              </p>
            </div>
            <button
              onClick={logout}
              title="Logout"
              className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-destructive transition-colors"
            >
              <LogOut size={15} />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
