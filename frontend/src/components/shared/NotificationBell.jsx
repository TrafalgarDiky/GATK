import { useEffect, useRef, useState } from 'react'
import { Bell, ClipboardList, UserPlus, CheckCircle2, XCircle, ChevronRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { useAuth } from '@/hooks/useAuth'
import client from '@/api/client'

// ── API helpers ───────────────────────────────────────────────
function fetchPendingPermintaan() {
  return client.get('/permintaan', { params: { status: 'MENUNGGU_ADMIN', limit: 10, page: 1 } })
    .then(r => r.data.data?.items ?? [])
}

function fetchPendingUsers() {
  return client.get('/users', { params: { status: 'BELUM_VERIFIKASI', limit: 10, page: 1 } })
    .then(r => r.data.data?.items ?? [])
}

function fetchMyPermintaan(role) {
  if (role !== 'STAFF') return Promise.resolve([])
  return client.get('/permintaan', { params: { limit: 20, page: 1 } })
    .then(r => r.data.data?.items ?? [])
}

// ── localStorage read/write ───────────────────────────────────
const STORAGE_KEY = 'gatk-notif-read'

function getReadSet() {
  try { return new Set(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')) }
  catch { return new Set() }
}

function markRead(ids) {
  const s = getReadSet()
  ids.forEach(id => s.add(id))
  localStorage.setItem(STORAGE_KEY, JSON.stringify([...s]))
}

// ── Notif item builder ────────────────────────────────────────
// href selalu menuju halaman menu yang sudah ada — tidak membuat route baru.
// Admin: /admin/permintaan (menu Permintaan) dan /admin/users (menu Pengguna)
// Staff: /staff/permintaan (menu Riwayat Permintaan)

function buildAdminNotifs(permintaanList, userList, readSet) {
  const items = []

  for (const p of permintaanList) {
    items.push({
      id: `perm-${p.id}`,
      icon: ClipboardList,
      iconBg: '#e7eefe',
      iconColor: '#2563eb',
      title: 'Permintaan baru masuk',
      body: `${p.kodePermintaan} — ${p.peminta?.nama ?? 'Staff'}`,
      href: '/admin/permintaan',
      isRead: readSet.has(`perm-${p.id}`),
    })
  }

  for (const u of userList) {
    items.push({
      id: `user-${u.id}`,
      icon: UserPlus,
      iconBg: '#dcf3e3',
      iconColor: '#15803d',
      title: 'Pengguna baru mendaftar',
      body: `${u.nama} — ${u.divisi ?? u.role}`,
      href: '/admin/users',
      isRead: readSet.has(`user-${u.id}`),
    })
  }

  return items
}

function buildStaffNotifs(permintaanList, readSet) {
  const items = []

  for (const p of permintaanList) {
    if (p.statusAdmin === 'DITOLAK_ADMIN') {
      items.push({
        id: `staff-reject-${p.id}`,
        icon: XCircle,
        iconBg: '#fce4df',
        iconColor: '#c0341b',
        title: 'Permintaan ditolak',
        body: p.catatanAdmin
          ? `${p.kodePermintaan} — "${p.catatanAdmin}"`
          : `${p.kodePermintaan} — ditolak oleh admin`,
        href: '/staff/permintaan',
        isRead: readSet.has(`staff-reject-${p.id}`),
      })
    } else if (p.statusAdmin === 'DISETUJUI_ADMIN') {
      items.push({
        id: `staff-approve-${p.id}`,
        icon: CheckCircle2,
        iconBg: '#dcf3e3',
        iconColor: '#15803d',
        title: 'Permintaan disetujui',
        body: `${p.kodePermintaan} — sedang diproses`,
        href: '/staff/permintaan',
        isRead: readSet.has(`staff-approve-${p.id}`),
      })
    }
  }

  // hanya tampil 10 terbaru
  return items.slice(0, 10)
}

// ── Component ─────────────────────────────────────────────────
export function NotificationBell() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const isAdmin = user?.role === 'ADMIN'
  const isStaff = user?.role === 'STAFF'

  const [open, setOpen] = useState(false)
  const [readSet, setReadSet] = useState(() => getReadSet())
  const ref = useRef(null)

  // Close on outside click
  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  // Admin: pending permintaan + pending users (refresh every 30s)
  const { data: pendingPermintaan = [] } = useQuery({
    queryKey: ['notif', 'admin', 'permintaan'],
    queryFn: fetchPendingPermintaan,
    enabled: isAdmin,
    refetchInterval: 30_000,
    retry: false,
  })

  const { data: pendingUsers = [] } = useQuery({
    queryKey: ['notif', 'admin', 'users'],
    queryFn: fetchPendingUsers,
    enabled: isAdmin,
    refetchInterval: 30_000,
    retry: false,
  })

  // Staff: own recent permintaan (refresh every 30s)
  const { data: myPermintaan = [] } = useQuery({
    queryKey: ['notif', 'staff', 'permintaan'],
    queryFn: () => fetchMyPermintaan(user?.role),
    enabled: isStaff,
    refetchInterval: 30_000,
    retry: false,
  })

  const notifs = isAdmin
    ? buildAdminNotifs(pendingPermintaan, pendingUsers, readSet)
    : buildStaffNotifs(myPermintaan, readSet)

  const unreadCount = notifs.filter(n => !n.isRead).length

  function handleOpen() {
    setOpen(v => !v)
  }

  function handleClickNotif(notif) {
    markRead([notif.id])
    setReadSet(getReadSet())
    setOpen(false)
    navigate(notif.href)
  }

  function handleMarkAllRead() {
    markRead(notifs.map(n => n.id))
    setReadSet(getReadSet())
  }

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      {/* Bell button */}
      <button
        title="Notifikasi"
        onClick={handleOpen}
        style={{
          position: 'relative',
          display: 'inline-grid', placeItems: 'center',
          width: '36px', height: '36px', borderRadius: '9px',
          border: '1px solid #e4e8ee',
          background: open ? '#f7f9fb' : '#fff',
          color: '#3c4658', cursor: 'pointer',
          transition: 'background .14s',
        }}
        onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
        onMouseLeave={e => { if (!open) e.currentTarget.style.background = '#fff' }}
      >
        <Bell size={16} />
        {unreadCount > 0 && (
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
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      <div style={{
        position: 'absolute', top: 'calc(100% + 9px)', right: 0,
        width: '340px', background: '#fff', border: '1px solid #e4e8ee',
        borderRadius: '13px',
        boxShadow: '0 6px 20px -6px rgba(14,23,38,.16), 0 2px 6px rgba(14,23,38,.05)',
        zIndex: 50,
        opacity: open ? 1 : 0,
        transform: open ? 'none' : 'translateY(-6px) scale(.98)',
        transformOrigin: 'top right',
        pointerEvents: open ? 'auto' : 'none',
        transition: 'opacity .15s, transform .15s',
        overflow: 'hidden',
      }}>
        {/* Header */}
        <div style={{
          padding: '14px 16px 12px',
          borderBottom: '1px solid #eef1f5',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '14px', fontWeight: 700, color: '#0e1726' }}>
              Notifikasi
            </span>
            {unreadCount > 0 && (
              <span style={{
                padding: '2px 7px', borderRadius: '999px',
                background: '#ef4444', color: '#fff',
                fontSize: '11px', fontWeight: 700,
              }}>
                {unreadCount}
              </span>
            )}
          </div>
          {unreadCount > 0 && (
            <button
              onClick={handleMarkAllRead}
              style={{
                background: 'none', border: 0, cursor: 'pointer',
                fontSize: '12px', color: '#2563eb', fontWeight: 600,
                fontFamily: 'inherit', padding: '2px 4px',
              }}
            >
              Tandai semua dibaca
            </button>
          )}
        </div>

        {/* List */}
        <div style={{ maxHeight: '380px', overflowY: 'auto' }}>
          {notifs.length === 0 ? (
            <div style={{ padding: '32px 16px', textAlign: 'center' }}>
              <Bell size={28} style={{ color: '#d1d5db', margin: '0 auto 10px' }} />
              <p style={{ margin: 0, fontSize: '13px', color: '#98a2b3' }}>
                Tidak ada notifikasi
              </p>
            </div>
          ) : (
            notifs.map((notif, i) => {
              const Icon = notif.icon
              return (
                <button
                  key={notif.id}
                  onClick={() => handleClickNotif(notif)}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: '12px',
                    width: '100%', padding: '13px 16px',
                    borderBottom: i < notifs.length - 1 ? '1px solid #eef1f5' : 'none',
                    background: notif.isRead ? 'transparent' : 'rgba(37,99,235,.04)',
                    border: 0, cursor: 'pointer',
                    textAlign: 'left', fontFamily: 'inherit',
                    transition: 'background .12s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
                  onMouseLeave={e => e.currentTarget.style.background = notif.isRead ? 'transparent' : 'rgba(37,99,235,.04)'}
                >
                  {/* Icon */}
                  <span style={{
                    width: '34px', height: '34px', borderRadius: '9px', flexShrink: 0,
                    background: notif.iconBg, color: notif.iconColor,
                    display: 'grid', placeItems: 'center',
                  }}>
                    <Icon size={16} />
                  </span>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px' }}>
                      <p style={{
                        margin: 0, fontSize: '13px', fontWeight: 600,
                        color: '#0e1726', lineHeight: 1.3,
                      }}>
                        {notif.title}
                      </p>
                      {!notif.isRead && (
                        <span style={{
                          width: '7px', height: '7px', borderRadius: '999px',
                          background: '#2563eb', flexShrink: 0,
                        }} />
                      )}
                    </div>
                    <p style={{
                      margin: '3px 0 0', fontSize: '12px', color: '#6b7689',
                      lineHeight: 1.4,
                      overflow: 'hidden', textOverflow: 'ellipsis',
                      display: '-webkit-box', WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                    }}>
                      {notif.body}
                    </p>
                  </div>

                  <ChevronRight size={14} style={{ color: '#d1d5db', flexShrink: 0, marginTop: '2px' }} />
                </button>
              )
            })
          )}
        </div>

        {/* Footer link */}
        {notifs.length > 0 && (
          <div style={{
            padding: '10px 16px', borderTop: '1px solid #eef1f5',
            textAlign: 'center',
          }}>
            <button
              onClick={() => {
                setOpen(false)
                navigate(isAdmin ? '/admin/permintaan' : '/staff/permintaan')
              }}
              style={{
                background: 'none', border: 0, cursor: 'pointer',
                fontSize: '12.5px', fontWeight: 600, color: '#2563eb',
                fontFamily: 'inherit',
              }}
            >
              Lihat semua permintaan
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
