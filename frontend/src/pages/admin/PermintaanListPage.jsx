import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { usePermintaanList } from '@/hooks/usePermintaan'
import { STATUS_ADMIN } from '@/utils/statusConfig'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Toolbar, FilterSelect, BtnOutline, CodePill } from '@/components/shared/GatkUI'
import { PermintaanDetailDialog } from '@/components/shared/PermintaanDetailDialog'

const STATUS_OPTIONS = Object.entries(STATUS_ADMIN).map(([value, { label }]) => ({ value, label }))
const LIMIT = 10

export default function PermintaanListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [selectedId, setSelectedId] = useState(null)

  const page   = parseInt(searchParams.get('page')   || '1', 10)
  const status = searchParams.get('status') || ''
  const search = searchParams.get('search') || ''

  const [searchInput, setSearchInput] = useState(search)
  const debounceRef = useRef(null)
  const searchDirty = useRef(false)

  // Hanya jalan saat user benar-benar mengetik — jangan ikut re-run saat URL
  // (mis. ?page=2) berubah, karena itu akan mereset page ke 1.
  useEffect(() => {
    if (!searchDirty.current) return
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => {
      setSearchParams(prev => {
        const next = new URLSearchParams(prev)
        searchInput.trim() ? next.set('search', searchInput.trim()) : next.delete('search')
        next.set('page', '1')
        return next
      })
    }, 400)
    return () => clearTimeout(debounceRef.current)
  }, [searchInput]) // eslint-disable-line react-hooks/exhaustive-deps

  const params = {
    page, limit: LIMIT,
    ...(search && { search }),
    ...(status && { status }),
  }
  const { data, isLoading } = usePermintaanList(params)
  const rows = data?.items ?? []
  const meta = data?.meta  ?? {}

  function setParam(key, value) {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      value ? next.set(key, value) : next.delete(key)
      if (key !== 'page') next.set('page', '1')
      return next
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
      key: 'kodePermintaan', header: 'Kode Permintaan',
      render: val => <CodePill>{val}</CodePill>,
    },
    {
      key: 'peminta', header: 'Peminta',
      render: v => <span style={{ fontWeight: 600, color: '#0e1726' }}>{v?.nama ?? '—'}</span>,
    },
    {
      key: '_divisi', header: 'Divisi',
      render: (_, row) => (
        <span style={{
          display: 'inline-flex', alignItems: 'center', height: '23px', padding: '0 9px',
          borderRadius: '999px', fontSize: '11.5px', fontWeight: 600,
          background: '#eef1f6', color: '#3c4658', border: '1px solid #dfe4ec',
        }}>
          {row.peminta?.divisi ?? '—'}
        </span>
      ),
    },
    {
      key: 'createdAt', header: 'Tanggal',
      render: v => (
        <span style={{ fontFamily: "'JetBrains Mono', monospace", color: '#6b7689', fontSize: '12.5px' }}>
          {v ? new Date(v).toLocaleDateString('id-ID') : '—'}
        </span>
      ),
    },
    {
      key: 'statusAdmin', header: 'Status',
      render: v => <StatusBadge type="admin" value={v} />,
    },
    {
      key: '_aksi', header: 'Aksi', className: 'text-right',
      render: (_, row) => (
        <BtnOutline onClick={() => setSelectedId(row.id)}>
          Detail →
        </BtnOutline>
      ),
    },
  ]

  return (
    <>
      <PageHeader title="Daftar Permintaan" subtitle="Kelola seluruh permintaan ATK dari staff" />

      <Toolbar
        searchValue={searchInput}
        onSearchChange={e => { searchDirty.current = true; setSearchInput(e.target.value) }}
        searchPlaceholder="Cari kode atau nama peminta…"
      >
        <FilterSelect value={status} onChange={e => setParam('status', e.target.value)}>
          <option value="">Semua Status</option>
          {STATUS_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
        </FilterSelect>
      </Toolbar>

      <DataTable
        columns={columns}
        data={rows}
        loading={isLoading}
        emptyTitle="Belum ada permintaan"
        page={page}
        totalPages={meta.totalPages ?? 1}
        onPageChange={p => setParam('page', String(p))}
      />

      <PermintaanDetailDialog
        id={selectedId}
        open={!!selectedId}
        onOpenChange={open => !open && setSelectedId(null)}
      />
    </>
  )
}
