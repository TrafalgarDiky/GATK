import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard,
  Package,
  PackagePlus,
  Archive,
  FileText,
  ClipboardList,
  TrendingDown,
  Database,
  ArrowLeftRight,
  Users,
  LogOut,
  ShoppingCart,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useCart } from '@/contexts/CartContext'
import { cn } from '@/lib/utils'

// ── Nav structure (mirrors prototype's NAV) ──────────────────
// Profil is intentionally NOT here — it lives in the topbar dropdown

const ADMIN_NAV = [
  {
    items: [
      { label: 'Dashboard', path: '/admin', icon: LayoutDashboard, end: true },
    ],
  },
  {
    groupLabel: 'Inventori',
    items: [
      { label: 'Data Barang',    path: '/admin/barang',         icon: Package },
      { label: 'Log Stok',       path: '/admin/stok',           icon: Archive, end: true },
      { label: 'Restock Barang', path: '/admin/stok/masuk',     icon: PackagePlus },
    ],
  },
  {
    groupLabel: 'Permintaan',
    items: [
      { label: 'Daftar Permintaan', path: '/admin/permintaan', icon: FileText },
      { label: 'Monitoring Tugas',  path: '/admin/tugas',       icon: ClipboardList },
    ],
  },
  {
    groupLabel: 'Laporan',
    items: [
      { label: 'Pengeluaran', path: '/admin/laporan/pengeluaran', icon: TrendingDown },
      { label: 'Posisi Stok', path: '/admin/laporan/stok',        icon: Database },
      { label: 'Mutasi Stok', path: '/admin/laporan/mutasi',      icon: ArrowLeftRight },
    ],
  },
  {
    groupLabel: 'Kelola',
    items: [
      { label: 'Manajemen User', path: '/admin/users', icon: Users },
    ],
  },
]

const STAFF_NAV = [
  {
    items: [
      { label: 'Dashboard', path: '/staff', icon: LayoutDashboard, end: true },
    ],
  },
  {
    groupLabel: 'Inventori',
    items: [
      { label: 'Katalog ATK', path: '/staff/barang', icon: Package },
    ],
  },
  {
    groupLabel: 'Permintaan',
    items: [
      { label: 'Permintaan', path: '/staff/permintaan/baru', icon: ShoppingCart, cartBadge: true },
      { label: 'Riwayat Permintaan', path: '/staff/permintaan', icon: ClipboardList, end: true },
    ],
  },
]

// ── NavItem ──────────────────────────────────────────────────

function NavItem({ item, collapsed, cartCount }) {
  const Icon = item.icon
  const badge = item.cartBadge ? cartCount : (item.badge ?? null)
  return (
    <NavLink
      to={item.path}
      end={item.end}
      title={collapsed ? item.label : undefined}
      className={({ isActive }) =>
        cn(
          'relative flex items-center rounded-[9px] mb-0.5 cursor-pointer no-underline',
          'transition-colors duration-[140ms]',
          collapsed ? 'justify-center px-0 py-[9px] gap-0' : 'px-3 py-[9px] gap-[11px]',
          isActive ? 'font-semibold' : 'font-medium'
        )
      }
      style={({ isActive }) => ({
        color: isActive ? '#ffffff' : '#c5cdda',
        background: isActive ? 'rgba(255,255,255,.07)' : 'transparent',
      })}
      onMouseEnter={e => {
        if (!e.currentTarget.dataset.active) {
          e.currentTarget.style.background = 'rgba(255,255,255,.055)'
          e.currentTarget.style.color = '#ffffff'
        }
      }}
      onMouseLeave={e => {
        if (!e.currentTarget.dataset.active) {
          e.currentTarget.style.background = e.currentTarget.classList.contains('active-nav')
            ? 'rgba(255,255,255,.07)'
            : 'transparent'
          e.currentTarget.style.color = e.currentTarget.classList.contains('active-nav')
            ? '#ffffff'
            : '#c5cdda'
        }
      }}
    >
      {({ isActive }) => (
        <>
          {/* Left accent bar on active — always shown, works in rail too */}
          {isActive && (
            <span
              style={{
                position: 'absolute', left: '-12px', top: '8px', bottom: '8px',
                width: '3px', borderRadius: '0 3px 3px 0', background: '#2563eb',
              }}
            />
          )}
          <Icon
            size={collapsed ? 20 : 18}
            style={{
              flexShrink: 0,
              opacity: isActive ? 1 : 0.82,
              color: isActive ? '#8fb0fb' : 'currentColor',
            }}
          />
          {!collapsed && (
            <span style={{ fontSize: '13.5px', flex: 1 }}>{item.label}</span>
          )}
          {/* Badge — dot in rail, pill when expanded */}
          {badge != null && badge > 0 && (
            collapsed ? (
              <span style={{
                position: 'absolute', top: '4px', right: '11px',
                width: '7px', height: '7px', borderRadius: '999px',
                background: '#2563eb', boxShadow: '0 0 0 2px #0e1421',
              }} />
            ) : (
              <span style={{
                marginLeft: 'auto', fontSize: '11px', fontWeight: 700,
                background: '#2563eb', color: '#fff',
                minWidth: '19px', height: '19px', padding: '0 6px',
                borderRadius: '999px', display: 'grid', placeItems: 'center',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {badge}
              </span>
            )
          )}
        </>
      )}
    </NavLink>
  )
}

// ── Sidebar ──────────────────────────────────────────────────

export function Sidebar({ collapsed, isMobile = false, navOpen = false, onToggle }) {
  const { user, logout } = useAuth()
  const cartCtx = useCart()
  const cartCount = cartCtx?.cart?.length ?? 0
  const nav = user?.role === 'ADMIN' ? ADMIN_NAV : STAFF_NAV

  // On mobile: expanded when navOpen, rail otherwise.
  // On desktop: use the collapsed prop.
  const effectiveCollapsed = isMobile ? !navOpen : collapsed

  // On mobile + open: fixed overlay at 256px. Otherwise sticky in the grid column.
  const positionStyles = isMobile && navOpen
    ? {
        position: 'fixed', top: 0, left: 0,
        width: '256px', height: '100vh',
        zIndex: 60,
        boxShadow: '0 24px 60px -18px rgba(14,23,38,.34)',
      }
    : {
        position: 'sticky', top: 0,
        height: '100vh', minWidth: 0,
        zIndex: isMobile ? 60 : 'auto',
      }

  return (
    <aside
      style={{
        backgroundColor: '#0e1421',
        borderRight: '1px solid rgba(255,255,255,.07)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        ...positionStyles,
      }}
    >
      {/* ── Brand / toggle ── */}
      <div
        onClick={onToggle}
        title="Klik logo untuk melipat / membuka menu"
        style={{
          height: '64px',
          display: 'flex',
          alignItems: 'center',
          gap: effectiveCollapsed ? 0 : '11px',
          padding: effectiveCollapsed ? 0 : '0 20px',
          justifyContent: effectiveCollapsed ? 'center' : 'flex-start',
          borderBottom: '1px solid rgba(255,255,255,.07)',
          cursor: 'pointer',
          flexShrink: 0,
          transition: 'padding .18s, gap .18s',
          userSelect: 'none',
        }}
        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,.045)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        {/* Brand mark */}
        <div
          style={{
            width: '34px', height: '34px', borderRadius: '9px', flexShrink: 0,
            background: 'linear-gradient(150deg, #2563eb 0%, #4f7df3 100%)',
            display: 'grid', placeItems: 'center',
            color: '#fff', fontWeight: 800, fontSize: '15px', letterSpacing: '.02em',
            boxShadow: '0 2px 8px rgba(37,99,235,.45), inset 0 1px 0 rgba(255,255,255,.25)',
          }}
        >
          G
        </div>

        {/* Brand text — hidden in rail */}
        <div
          style={{
            overflow: 'hidden',
            whiteSpace: 'nowrap',
            opacity: effectiveCollapsed ? 0 : 1,
            width: effectiveCollapsed ? 0 : 'auto',
            transition: 'opacity .18s, width .18s',
            pointerEvents: effectiveCollapsed ? 'none' : 'auto',
          }}
        >
          <div style={{ color: '#fff', fontWeight: 800, fontSize: '16px', letterSpacing: '.01em', lineHeight: 1.1 }}>
            GATK
          </div>
          <div style={{ color: '#6a748a', fontSize: '11px', fontWeight: 500, marginTop: '1px' }}>
            Gudang ATK
          </div>
        </div>
      </div>

      {/* ── Navigation ── */}
      <nav
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: effectiveCollapsed ? '14px' : '14px 12px 20px',
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(255,255,255,.09) transparent',
        }}
      >
        {nav.map((group, gi) => (
          <div
            key={gi}
            style={{
              marginTop: gi === 0 ? '4px' : effectiveCollapsed ? '9px' : '18px',
              paddingTop: gi > 0 && effectiveCollapsed ? '9px' : 0,
              borderTop: gi > 0 && effectiveCollapsed ? '1px solid rgba(255,255,255,.07)' : 'none',
            }}
          >
            {/* Group label — hidden in rail */}
            {!effectiveCollapsed && group.groupLabel && (
              <div
                style={{
                  color: '#6a748a', fontSize: '10.5px', fontWeight: 700,
                  letterSpacing: '.14em', textTransform: 'uppercase',
                  padding: '0 12px 8px',
                }}
              >
                {group.groupLabel}
              </div>
            )}

            {group.items.map(item => (
              <NavItem
                key={item.path + (item.end ? ':end' : '')}
                item={item}
                collapsed={effectiveCollapsed}
                cartCount={cartCount}
              />
            ))}
          </div>
        ))}
      </nav>

      {/* ── Footer: logout ── */}
      <div
        style={{
          padding: '12px',
          borderTop: '1px solid rgba(255,255,255,.07)',
          flexShrink: 0,
        }}
      >
        <button
          onClick={logout}
          title={effectiveCollapsed ? 'Keluar' : undefined}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: effectiveCollapsed ? 0 : '11px',
            justifyContent: effectiveCollapsed ? 'center' : 'flex-start',
            width: '100%',
            padding: effectiveCollapsed ? '9px 0' : '9px 12px',
            borderRadius: '9px',
            border: 0,
            background: 'transparent',
            color: '#6a748a',
            cursor: 'pointer',
            transition: 'background .14s, color .14s',
            fontFamily: 'inherit',
          }}
          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,.05)'; e.currentTarget.style.color = '#fff' }}
          onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6a748a' }}
        >
          <LogOut size={effectiveCollapsed ? 20 : 18} style={{ flexShrink: 0, opacity: 0.82 }} />
          {!effectiveCollapsed && <span style={{ fontSize: '13.5px', fontWeight: 500 }}>Keluar</span>}
        </button>
      </div>
    </aside>
  )
}
