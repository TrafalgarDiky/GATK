import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Download, Box, Package, AlertTriangle, ArrowUpDown } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { Toolbar, BtnOutline, CodePill } from '@/components/shared/GatkUI'
import { useLaporanStok } from '@/hooks/useLaporan'
import { exportCsv } from '@/utils/exportCsv'

const SORT_OPTIONS = [
  { value: 'kode_asc',  label: 'Kode Barang (A→Z)' },
  { value: 'nama_asc',  label: 'Nama Barang (A→Z)' },
  { value: 'stok_asc',  label: 'Stok Terkritis Dulu' },
  { value: 'stok_desc', label: 'Stok Terbanyak Dulu' },
]

function StokStatusPill({ stok, min }) {
  const isEmpty = stok <= 0
  const isLow   = stok <= min
  const style = isEmpty
    ? { background: '#fce4df', color: '#c0341b', border: '1px solid #f4c2b8' }
    : isLow
      ? { background: '#fcefcf', color: '#b45309', border: '1px solid #f3dca0' }
      : { background: '#dcf3e3', color: '#15803d', border: '1px solid #b7e3c4' }
  const label = isEmpty ? 'Habis' : isLow ? 'Menipis' : 'Normal'
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '6px',
      height: '23px', padding: '0 9px', borderRadius: '999px',
      fontSize: '11.5px', fontWeight: 600, ...style,
    }}>
      <span style={{ width: '6px', height: '6px', borderRadius: '999px', background: 'currentColor', opacity: 0.9 }} />
      {label}
    </span>
  )
}

function KpiCard({ label, value, tintBg, tintColor, Icon, foot }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
      padding: '18px 18px 16px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: '#6b7689' }}>
          {label}
        </span>
        <span style={{ width: '34px', height: '34px', borderRadius: '9px', display: 'grid', placeItems: 'center', flexShrink: 0, background: tintBg, color: tintColor }}>
          <Icon size={18} />
        </span>
      </div>
      <div style={{ fontSize: '30px', fontWeight: 800, letterSpacing: '-.02em', marginTop: '12px', lineHeight: 1, fontFamily: "'JetBrains Mono', monospace", color: '#0e1726' }}>
        {value ?? '—'}
      </div>
      {foot && <div style={{ fontSize: '12px', color: '#6b7689', marginTop: '8px' }}>{foot}</div>}
    </div>
  )
}

export default function LaporanStokPage() {
  const [searchParams] = useSearchParams()

  const [search, setSearch]             = useState('')
  const [debouncedSearch, setDebounced] = useState('')
  const [sortField, setSortField]       = useState(() => {
    return searchParams.get('sort') === 'low' ? 'stok_asc' : 'kode_asc'
  })

  const debounceRef = useRef(null)

  useEffect(() => {
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setDebounced(search.trim()), 400)
    return () => clearTimeout(debounceRef.current)
  }, [search])

  const { data, isLoading } = useLaporanStok(
    debouncedSearch ? { search: debouncedSearch } : {}
  )

  const rawItems = data?.items ?? []
  const summary  = data?.summary ?? {}

  const items = useMemo(() => {
    const sorted = [...rawItems]
    switch (sortField) {
      case 'stok_asc':  return sorted.sort((a, b) => a.stok - b.stok)
      case 'stok_desc': return sorted.sort((a, b) => b.stok - a.stok)
      case 'nama_asc':  return sorted.sort((a, b) => a.namaBarang.localeCompare(b.namaBarang))
      case 'kode_asc':
      default:          return sorted.sort((a, b) => a.kodeBarang.localeCompare(b.kodeBarang))
    }
  }, [rawItems, sortField])

  const columns = [
    { key: 'kodeBarang', header: 'Kode', render: v => <CodePill>{v}</CodePill> },
    { key: 'namaBarang', header: 'Nama Barang', render: v => <span style={{ fontWeight: 600, color: '#0e1726' }}>{v}</span> },
    { key: 'kategori', header: 'Kategori', render: v => <span style={{ color: '#6b7689' }}>{v ?? '—'}</span> },
    { key: 'satuan', header: 'Satuan', className: 'text-center', render: v => <span style={{ color: '#6b7689' }}>{v}</span> },
    {
      key: 'stok', header: 'Stok', className: 'text-right',
      render: (v, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', justifyContent: 'flex-end' }}>
          <div style={{ width: '64px', height: '7px', borderRadius: '999px', background: '#e4e8ee', overflow: 'hidden' }}>
            <div style={{
              height: '100%', borderRadius: '999px',
              width: `${Math.min(100, Math.round((v / ((row.stokMinimum || 1) * 3)) * 100))}%`,
              background: v <= 0 ? '#c0341b' : v <= row.stokMinimum ? '#b45309' : '#15803d',
            }} />
          </div>
          <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: '13.5px', color: v <= 0 ? '#c0341b' : v <= row.stokMinimum ? '#b45309' : '#0e1726' }}>
            {v}
          </span>
        </div>
      ),
    },
    {
      key: 'stokMinimum', header: 'Min', className: 'text-right',
      render: v => <span style={{ fontFamily: "'JetBrains Mono', monospace", color: '#6b7689' }}>{v}</span>,
    },
    {
      key: '_status', header: 'Status',
      render: (_, row) => <StokStatusPill stok={row.stok} min={row.stokMinimum} />,
    },
  ]

  function handleEkspor() {
    const statusLabel = row => {
      if (row.stok <= 0) return 'Habis'
      if (row.stok <= row.stokMinimum) return 'Menipis'
      return 'Normal'
    }
    exportCsv(
      `laporan-stok_${new Date().toISOString().slice(0, 10)}.csv`,
      [
        { label: 'No',           key: (_, i) => i + 1 },
        { label: 'Kode Barang',  key: 'kodeBarang' },
        { label: 'Nama Barang',  key: 'namaBarang' },
        { label: 'Kategori',     key: row => row.kategori ?? '' },
        { label: 'Satuan',       key: 'satuan' },
        { label: 'Stok',         key: 'stok' },
        { label: 'Stok Minimum', key: 'stokMinimum' },
        { label: 'Status',       key: statusLabel },
      ],
      items,
    )
  }

  return (
    <>
      <PageHeader
        title="Laporan Posisi Stok"
        subtitle={data?.generatedAt
          ? `Snapshot per ${new Date(data.generatedAt).toLocaleString('id-ID')}`
          : 'Snapshot posisi stok saat ini'}
        action={
          <BtnOutline onClick={handleEkspor} disabled={items.length === 0 || isLoading}>
            <Download size={14} /> Ekspor CSV
          </BtnOutline>
        }
      />

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '20px' }}>
        <KpiCard label="Total Barang" value={summary.totalBarang} tintBg="#e7eefe" tintColor="#2563eb" Icon={Box} foot="Jenis terdaftar" />
        <KpiCard label="Total Unit" value={summary.totalUnit} tintBg="#eef1f6" tintColor="#3c4658" Icon={Package} foot="Akumulasi seluruh stok" />
        <KpiCard label="Low Stock" value={summary.lowStockCount}
          tintBg={summary.lowStockCount > 0 ? '#fce4df' : '#dcf3e3'}
          tintColor={summary.lowStockCount > 0 ? '#c0341b' : '#15803d'}
          Icon={AlertTriangle}
          foot={summary.lowStockCount > 0 ? 'Perlu perhatian' : 'Semua aman'} />
      </div>

      <Toolbar
        searchValue={search}
        onSearchChange={e => setSearch(e.target.value)}
        searchPlaceholder="Cari kode atau nama barang…"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <ArrowUpDown size={14} style={{ color: '#6b7689', flexShrink: 0 }} />
          <select
            value={sortField}
            onChange={e => setSortField(e.target.value)}
            style={{
              height: '42px', padding: '0 10px', borderRadius: '10px',
              border: '1px solid #e4e8ee', background: '#fff',
              fontSize: '13px', color: '#0e1726', cursor: 'pointer',
              fontFamily: 'inherit', outline: 'none',
            }}
          >
            {SORT_OPTIONS.map(o => (
              <option key={o.value} value={o.value}>{o.label}</option>
            ))}
          </select>
        </div>
      </Toolbar>

      <DataTable
        columns={columns}
        data={items}
        loading={isLoading}
        emptyTitle="Tidak ada barang"
        emptyDescription="Belum ada data barang dalam sistem"
        page={1}
        totalPages={1}
      />
    </>
  )
}
