import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { UserPlus } from 'lucide-react'
import toast from 'react-hot-toast'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { UserDetailDialog } from '@/components/shared/UserDetailDialog'
import { TambahUserDialog } from '@/components/shared/TambahUserDialog'
import { useUsers, useVerifyUser, useRejectUser, useDeactivateUser } from '@/hooks/useUsers'
import { STATUS_AKUN } from '@/utils/statusConfig'
import { Toolbar, FilterSelect, BtnPrimary } from '@/components/shared/GatkUI'

const ROLE_OPTIONS   = [{ value: 'ADMIN', label: 'Admin' }, { value: 'STAFF', label: 'Staff' }, { value: 'PETUGAS', label: 'Petugas' }]
const STATUS_OPTIONS = Object.entries(STATUS_AKUN).map(([v, { label }]) => ({ value: v, label }))
const ROLE_LABEL     = { ADMIN: 'Admin', STAFF: 'Staff', PETUGAS: 'Petugas' }
const LIMIT = 10

export default function UsersListPage() {
  const [sp, setSp] = useSearchParams()

  const page       = parseInt(sp.get('page') || '1', 10)
  const role       = sp.get('role')       || ''
  const statusAkun = sp.get('statusAkun') || ''
  const search     = sp.get('search')     || ''

  const [searchInput,    setSearchInput]    = useState(search)
  const [selectedUserId, setSelectedUserId] = useState(null)
  const [dialogTambah,   setDialogTambah]   = useState(false)
  const debounceRef = useRef(null)

  const verifyUser     = useVerifyUser()
  const rejectUser     = useRejectUser()
  const deactivateUser = useDeactivateUser()

  function handleVerify(id) {
    verifyUser.mutate(id, {
      onSuccess: () => toast.success('User berhasil diverifikasi'),
      onError: (err) => toast.error(err.response?.data?.error?.message ?? 'Gagal memverifikasi'),
    })
  }
  function handleReject(id) {
    rejectUser.mutate(id, {
      onSuccess: () => toast.success('User ditolak'),
      onError: (err) => toast.error(err.response?.data?.error?.message ?? 'Gagal menolak'),
    })
  }
  function handleDeactivate(id) {
    deactivateUser.mutate(id, {
      onSuccess: () => toast.success('User dinonaktifkan'),
      onError: (err) => toast.error(err.response?.data?.error?.message ?? 'Gagal nonaktifkan'),
    })
  }

  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setSp(prev => {
        const n = new URLSearchParams(prev)
        searchInput.trim() ? n.set('search', searchInput.trim()) : n.delete('search')
        n.set('page', '1')
        return n
      })
    }, 400)
    return () => clearTimeout(debounceRef.current)
  }, [searchInput, setSp])

  const { data, isLoading } = useUsers({
    page, limit: LIMIT,
    ...(search     && { search }),
    ...(role       && { role }),
    ...(statusAkun && { statusAkun }),
  })

  const items = data?.items ?? []
  const meta  = data?.meta  ?? {}

  function setParam(key, value) {
    setSp(prev => {
      const n = new URLSearchParams(prev)
      value ? n.set(key, value) : n.delete(key)
      if (key !== 'page') n.set('page', '1')
      return n
    })
  }

  const columns = [
    {
      key: '_no', header: 'No', className: 'w-10 text-center',
      render: (_, __, i) => (
        <span style={{ color: '#98a2b3', fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px' }}>
          {String((page - 1) * LIMIT + i + 1).padStart(2, '0')}
        </span>
      ),
    },
    {
      key: 'nama', header: 'Nama',
      render: (v, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
          <span style={{
            width: '34px', height: '34px', borderRadius: '9px', flexShrink: 0,
            background: 'linear-gradient(150deg, #1f2a40, #34405c)',
            display: 'grid', placeItems: 'center',
            color: '#fff', fontWeight: 700, fontSize: '12px',
          }}>
            {v?.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase() || '?'}
          </span>
          <div>
            <div style={{ fontWeight: 600, color: '#0e1726', fontSize: '13.5px' }}>{v}</div>
            <div style={{ fontSize: '12px', color: '#6b7689', fontFamily: "'JetBrains Mono', monospace" }}>{row.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'divisi', header: 'Divisi', className: 'text-center',
      render: v => (
        <span style={{
          display: 'inline-flex', alignItems: 'center', height: '23px', padding: '0 9px',
          borderRadius: '999px', fontSize: '11.5px', fontWeight: 600,
          background: '#eef1f6', color: '#3c4658', border: '1px solid #dfe4ec',
        }}>
          {v ?? '—'}
        </span>
      ),
    },
    {
      key: 'role', header: 'Role',
      render: v => (
        <span style={{
          display: 'inline-flex', alignItems: 'center', height: '23px', padding: '0 9px',
          borderRadius: '999px', fontSize: '11.5px', fontWeight: 600,
          background: '#dceefb', color: '#1d6fb8', border: '1px solid #b3ddf5',
        }}>
          {ROLE_LABEL[v] ?? v}
        </span>
      ),
    },
    {
      key: 'statusAkun', header: 'Status',
      render: v => <StatusBadge type="akun" value={v} />,
    },
    {
      key: '_aksi', header: 'Aksi', className: 'text-right',
      render: (_, row) => (
        <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {row.statusAkun === 'BELUM_VERIFIKASI' && (
            <>
              <QuickBtn
                label="Verifikasi"
                bg="#2563eb" bgHover="#1d4fd7" color="#fff"
                disabled={verifyUser.isPending}
                onClick={() => handleVerify(row.id)}
              />
              <QuickBtn
                label="Tolak"
                bg="#fff" bgHover="#fce4df" color="#c0341b"
                border="1px solid #f4c2b8"
                disabled={rejectUser.isPending}
                onClick={() => handleReject(row.id)}
              />
            </>
          )}
          {row.statusAkun === 'AKTIF' && (
            <QuickBtn
              label="Nonaktifkan"
              bg="#fff" bgHover="#fcefcf" color="#b45309"
              border="1px solid #f3dca0"
              disabled={deactivateUser.isPending}
              onClick={() => handleDeactivate(row.id)}
            />
          )}
          <QuickBtn
            label="Detail"
            bg="#fff" bgHover="#f7f9fb" color="#0e1726"
            border="1px solid #e4e8ee"
            onClick={() => setSelectedUserId(row.id)}
          />
        </div>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Manajemen User"
        subtitle="Kelola dan setujui akun pengguna yang mendaftar"
        action={
          <BtnPrimary onClick={() => setDialogTambah(true)}>
            <UserPlus size={16} /> Tambah User
          </BtnPrimary>
        }
      />

      <Toolbar
        searchValue={searchInput}
        onSearchChange={e => setSearchInput(e.target.value)}
        searchPlaceholder="Cari nama atau email…"
      >
        <FilterSelect value={role} onChange={e => setParam('role', e.target.value)}>
          <option value="">Semua Role</option>
          {ROLE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </FilterSelect>
        <FilterSelect value={statusAkun} onChange={e => setParam('statusAkun', e.target.value)}>
          <option value="">Semua Status</option>
          {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </FilterSelect>
      </Toolbar>

      <DataTable
        columns={columns}
        data={items}
        loading={isLoading}
        emptyTitle="Belum ada user"
        emptyDescription="Belum ada user yang mendaftar."
        page={page}
        totalPages={meta.totalPages ?? 1}
        onPageChange={p => setParam('page', String(p))}
      />

      <TambahUserDialog
        key={String(dialogTambah)}
        open={dialogTambah}
        onOpenChange={setDialogTambah}
        onViewDetail={id => { setDialogTambah(false); setSelectedUserId(id) }}
      />

      <UserDetailDialog
        id={selectedUserId}
        open={!!selectedUserId}
        onOpenChange={open => !open && setSelectedUserId(null)}
      />
    </>
  )
}

function QuickBtn({ label, bg, bgHover, color = '#fff', border = 'none', disabled, onClick }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        height: '33px', padding: '0 12px', borderRadius: '8px',
        border, background: bg, color,
        fontSize: '12.5px', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background .14s, border-color .14s', fontFamily: 'inherit',
        opacity: disabled ? 0.6 : 1, whiteSpace: 'nowrap',
      }}
      onMouseEnter={e => !disabled && (e.currentTarget.style.background = bgHover)}
      onMouseLeave={e => !disabled && (e.currentTarget.style.background = bg)}
    >
      {label}
    </button>
  )
}
