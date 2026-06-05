import { useState, useEffect, useRef } from 'react'
import { Bell, User, LogOut, ShoppingCart } from 'lucide-react'
import { useNavigate, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { useAuth } from '@/hooks/useAuth'
import { useCart } from '@/contexts/CartContext'
import { cn } from '@/lib/utils'

const MOBILE_BP = 860

export function AppShell({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const cartCtx = useCart()
  const cartCount = cartCtx?.cart?.length ?? 0

  // ── Sidebar state ──────────────────────────────────────────
  const [collapsed, setCollapsed] = useState(
    () => localStorage.getItem('gatk-nav') === 'collapsed'
  )
  const [isMobile, setIsMobile] = useState(() => window.innerWidth <= MOBILE_BP)
  const [navOpen,  setNavOpen]  = useState(false)

  useEffect(() => {
    function sync() {
      const mobile = window.innerWidth <= MOBILE_BP
      setIsMobile(mobile)
      if (!mobile) setNavOpen(false)
    }
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [])

  function toggleSidebar() {
    if (isMobile) {
      setNavOpen(v => !v)
    } else {
      setCollapsed(prev => {
        const next = !prev
        localStorage.setItem('gatk-nav', next ? 'collapsed' : 'open')
        return next
      })
    }
  }

  // ── Profile dropdown ───────────────────────────────────────
  const [ddOpen, setDdOpen] = useState(false)
  const ddRef = useRef(null)

  useEffect(() => {
    function onOutsideClick(e) {
      if (ddRef.current && !ddRef.current.contains(e.target)) setDdOpen(false)
    }
    document.addEventListener('mousedown', onOutsideClick)
    return () => document.removeEventListener('mousedown', onOutsideClick)
  }, [])

  const initials = user?.nama
    ? user.nama.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
    : 'U'

  const profilPath = user?.role === 'ADMIN' ? '/admin/profil' : '/staff/profil'

  // ── Shell class names ──────────────────────────────────────
  // On mobile: always rail grid; nav-open triggers fixed overlay on the Sidebar.
  // On desktop: nav-collapsed shrinks grid to rail.
  const shellClass = cn(
    'gatk-shell',
    isMobile ? 'is-mobile' : (collapsed ? 'nav-collapsed' : ''),
    isMobile && navOpen && 'nav-open'
  )

  return (
    <div className={shellClass}>
      <Sidebar
        collapsed={collapsed}
        isMobile={isMobile}
        navOpen={navOpen}
        onToggle={toggleSidebar}
      />

      {/* Mobile backdrop — covers content behind the open sidebar */}
      {isMobile && (
        <div
          onClick={() => setNavOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 55,
            background: 'rgba(14,23,38,.5)',
            opacity: navOpen ? 1 : 0,
            pointerEvents: navOpen ? 'auto' : 'none',
            transition: 'opacity .25s',
          }}
        />
      )}

      <div className="shell-main">
        {/* ── Topbar ── */}
        <header
          className="sticky top-0 z-20 flex shrink-0 items-center gap-4 border-b"
          style={{
            height: '64px',
            padding: '0 38px',
            background: 'rgba(255,255,255,.85)',
            backdropFilter: 'blur(10px)',
            borderColor: '#e4e8ee',
          }}
        >
          <div className="flex-1" />

          {/* Cart icon — Staff only */}
          {user?.role === 'STAFF' && (
            <button
              title="Keranjang permintaan"
              onClick={() => navigate('/staff/permintaan/baru')}
              style={{
                position: 'relative',
                display: 'inline-grid', placeItems: 'center',
                width: '36px', height: '36px', borderRadius: '9px',
                border: '1px solid #e4e8ee', background: '#fff',
                color: '#3c4658', cursor: 'pointer',
                transition: 'background .14s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
              onMouseLeave={e => e.currentTarget.style.background = '#fff'}
            >
              <ShoppingCart size={16} />
              {cartCount > 0 && (
                <span style={{
                  position: 'absolute', top: '-5px', right: '-5px',
                  minWidth: '17px', height: '17px', borderRadius: '999px',
                  background: '#ef4444', color: '#fff',
                  fontSize: '10px', fontWeight: 700,
                  display: 'grid', placeItems: 'center',
                  padding: '0 4px',
                  fontFamily: "'JetBrains Mono', monospace",
                  boxShadow: '0 0 0 2px #fff',
                }}>
                  {cartCount}
                </span>
              )}
            </button>
          )}

          {/* Notification bell */}
          <button
            title="Notifikasi"
            style={{
              display: 'inline-grid', placeItems: 'center',
              width: '36px', height: '36px', borderRadius: '9px',
              border: '1px solid #e4e8ee', background: '#fff',
              color: '#3c4658', cursor: 'pointer',
              transition: 'background .14s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
            onMouseLeave={e => e.currentTarget.style.background = '#fff'}
          >
            <Bell size={16} />
          </button>

          {/* Profile dropdown */}
          <div className="relative" ref={ddRef}>
            <button
              onClick={() => setDdOpen(v => !v)}
              title="Akun"
              style={{
                display: 'inline-grid', placeItems: 'center',
                width: '36px', height: '36px', borderRadius: '9px',
                border: '1px solid #e4e8ee', background: '#fff',
                color: '#3c4658', cursor: 'pointer',
                transition: 'background .14s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
              onMouseLeave={e => e.currentTarget.style.background = '#fff'}
            >
              <User size={16} />
            </button>

            {/* Dropdown — fade+scale matching prototype */}
            <div
              style={{
                position: 'absolute', top: 'calc(100% + 9px)', right: 0,
                width: '248px', background: '#fff', border: '1px solid #e4e8ee',
                borderRadius: '13px',
                boxShadow: '0 6px 20px -6px rgba(14,23,38,.16), 0 2px 6px rgba(14,23,38,.05)',
                padding: '6px', zIndex: 50,
                opacity: ddOpen ? 1 : 0,
                transform: ddOpen ? 'none' : 'translateY(-6px) scale(.98)',
                transformOrigin: 'top right',
                pointerEvents: ddOpen ? 'auto' : 'none',
                transition: 'opacity .15s, transform .15s',
              }}
            >
              {/* Account header */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '11px', padding: '9px 9px 11px' }}>
                <span style={{
                  width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
                  background: 'linear-gradient(150deg, #1f2a40, #34405c)',
                  display: 'grid', placeItems: 'center',
                  color: '#fff', fontWeight: 700, fontSize: '13px', letterSpacing: '.03em',
                }}>
                  {initials}
                </span>
                <div style={{ minWidth: 0 }}>
                  <b style={{ display: 'block', fontSize: '13.5px', fontWeight: 700, lineHeight: 1.3, color: '#0e1726' }}>
                    {user?.nama ?? 'Pengguna'}
                  </b>
                  <span style={{
                    display: 'block', fontSize: '11.5px', color: '#6b7689',
                    fontFamily: "'JetBrains Mono', monospace",
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}>
                    {user?.email}
                  </span>
                </div>
              </div>

              <div style={{ height: '1px', background: '#eef1f5', margin: '4px' }} />

              <button
                onClick={() => { setDdOpen(false); navigate(profilPath) }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '11px',
                  width: '100%', padding: '10px', borderRadius: '9px',
                  border: 0, background: 'transparent', cursor: 'pointer',
                  fontSize: '13.5px', fontWeight: 500, color: '#3c4658', textAlign: 'left',
                  transition: 'background .12s', fontFamily: 'inherit',
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <User size={17} style={{ flexShrink: 0, opacity: 0.85 }} />
                <span>Info Akun</span>
              </button>

              <div style={{ height: '1px', background: '#eef1f5', margin: '4px' }} />

              <button
                onClick={() => { setDdOpen(false); logout() }}
                style={{
                  display: 'flex', alignItems: 'center', gap: '11px',
                  width: '100%', padding: '10px', borderRadius: '9px',
                  border: 0, background: 'transparent', cursor: 'pointer',
                  fontSize: '13.5px', fontWeight: 500, color: '#c0341b', textAlign: 'left',
                  transition: 'background .12s', fontFamily: 'inherit',
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#fce4df'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <LogOut size={17} style={{ flexShrink: 0, opacity: 0.85 }} />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </header>

        {/* ── Page content ── */}
        <div className="shell-content">
          <div
            key={location.pathname}
            className="page"
            style={{ padding: '30px 40px 64px', maxWidth: '1500px', margin: '0 auto', width: '100%' }}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
