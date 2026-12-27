import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Toolbar, FilterSelect, CodePill } from '@/components/shared/GatkUI'
import { useTugasMonitoring } from '@/hooks/useTugas'
import { STATUS_TUGAS } from '@/utils/statusConfig'

const STATUS_OPTIONS = Object.entries(STATUS_TUGAS).map(([value, { label }]) => ({ value, label }))
const LIMIT = 10

export default function TugasMonitoringPage() {
  const [sp, setSp] = useSearchParams()
  const page   = parseInt(sp.get('page')   || '1', 10)
  const status = sp.get('status') || ''
  const search = sp.get('search') || ''

  const [searchInput, setSearchInput] = useState(search)
  const debounceRef = useRef(null)
  const searchDirty = useRef(false)

  // Hanya jalan saat user benar-benar mengetik — jangan ikut re-run saat URL
  // (mis. ?page=2) berubah, karena itu akan mereset page ke 1.
  useEffect(() => {
    if (!searchDirty.current) return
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
  }, [searchInput]) // eslint-disable-line react-hooks/exhaustive-deps

  const { data, isLoading } = useTugasMonitoring({
    page,
    limit: LIMIT,
    ...(search  && { search }),
    ...(status  && { status }),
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
      key: '_no',
      header: 'No',
      className: 'w-10 text-center',
      render: (_, __, i) => (
        <span style={{ color: '#98a2b3', fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px' }}>
          {String((page - 1) * LIMIT + i + 1).padStart(2, '0')}
        </span>
      ),
    },
    {
      key: 'permintaan',
      header: 'Kode Permintaan',
      render: v => <CodePill>{v?.kodePermintaan ?? '-'}</CodePill>,
    },
    { key: '_peminta', header: 'Peminta',  render: (_, row) => row.permintaan?.peminta?.nama   ?? '-' },
    {
      key: '_divisi', header: 'Divisi',
      render: (_, row) => {
        const divisi = row.permintaan?.peminta?.divisi
        if (!divisi) return <span style={{ color: '#98a2b3' }}>—</span>
        return (
          <span style={{
            display: 'inline-flex', alignItems: 'center',
            height: '23px', padding: '0 9px', borderRadius: '999px',
            fontSize: '11.5px', fontWeight: 600,
            background: '#eef1f6', color: '#3c4658', border: '1px solid #dfe4ec',
          }}>
            {divisi}
          </span>
        )
      },
    },
    {
      key: 'statusTugas',
      header: 'Status',
      render: v => <StatusBadge type="tugas" value={v} />,
    },
    {
      key: '_petugas',
      header: 'Petugas',
      render: (_, row) => {
        const nama = row.petugas?.nama
        if (!nama) return (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '5px',
            fontSize: '12px', color: '#98a2b3', fontStyle: 'italic',
          }}>
            Belum diambil
          </span>
        )
        return (
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            fontSize: '13px', fontWeight: 600, color: '#0e1726',
          }}>
            <span style={{
              width: '22px', height: '22px', borderRadius: '6px', flexShrink: 0,
              background: 'linear-gradient(135deg, #1f2a40, #34405c)',
              display: 'grid', placeItems: 'center',
              color: '#fff', fontSize: '9px', fontWeight: 700, letterSpacing: '.03em',
            }}>
              {nama.trim().split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()}
            </span>
            {nama}
          </span>
        )
      },
    },
    {
      key: 'createdAt',
      header: 'Dibuat',
      render: v => new Date(v).toLocaleDateString('id-ID'),
    },
    {
      key: 'updatedAt',
      header: 'Diperbarui',
      render: v => new Date(v).toLocaleString('id-ID'),
    },
  ]

  return (
    <>
      <PageHeader title="Monitoring Tugas" subtitle="Pantau status distribusi barang ke seluruh divisi" />

      <Toolbar
        searchValue={searchInput}
        onSearchChange={e => { searchDirty.current = true; setSearchInput(e.target.value) }}
        searchPlaceholder="Cari kode permintaan atau nama peminta…"
      >
        <FilterSelect value={status} onChange={e => setParam('status', e.target.value)}>
          <option value="">Semua Status</option>
          {STATUS_OPTIONS.map(opt => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </FilterSelect>
      </Toolbar>

      <DataTable
        columns={columns}
        data={items}
        loading={isLoading}
        emptyTitle="Belum ada tugas"
        emptyDescription="Tugas akan muncul setelah permintaan disetujui admin"
        page={page}
        totalPages={meta.totalPages ?? 1}
        onPageChange={p => setParam('page', String(p))}
      />
    </>
  )
}
