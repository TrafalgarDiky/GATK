import { useState } from 'react'
import { Download, History, ClipboardList, TrendingUp, SlidersHorizontal } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { BtnOutline, CodePill } from '@/components/shared/GatkUI'
import { useLaporanMutasi } from '@/hooks/useLaporan'
import { exportCsv } from '@/utils/exportCsv'

const now = new Date()
const DEF_FROM = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10)
const DEF_TO   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).toISOString().slice(0, 10)

const inputStyle = {
  height: '42px', padding: '0 13px', borderRadius: '10px',
  border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
  fontSize: '13.5px', width: '180px', outline: 'none',
  transition: 'border-color .14s, box-shadow .14s', fontFamily: 'inherit',
}

const JENIS_META = {
  PERMINTAAN_DISETUJUI: { label: 'Permintaan', tintBg: '#e7eefe', tintColor: '#2563eb',  Icon: ClipboardList },
  RESTOCK:              { label: 'Restock',     tintBg: '#dcf3e3', tintColor: '#15803d',  Icon: TrendingUp },
  PENYESUAIAN:          { label: 'Penyesuaian', tintBg: '#fcefcf', tintColor: '#b45309',  Icon: SlidersHorizontal },
}

export default function LaporanMutasiPage() {
  const [from,    setFrom]    = useState(DEF_FROM)
  const [to,      setTo]      = useState(DEF_TO)
  const [applied, setApplied] = useState({ from: DEF_FROM, to: DEF_TO })

  const { data, isLoading } = useLaporanMutasi({
    from: applied.from,
    to: `${applied.to}T23:59:59.999Z`,
  })

  const items   = data?.items   ?? []
  const summary = data?.summary ?? {}
  const byJenis = summary.byJenis ?? {}

  function focus(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
  function blur(e)  { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

  const MONO = { fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }

  const columns = [
    { key: 'kodeBarang', header: 'Kode', render: v => <CodePill>{v}</CodePill> },
    { key: 'namaBarang', header: 'Nama Barang', render: v => <span style={{ fontWeight: 600, color: '#0e1726' }}>{v}</span> },
    { key: 'satuan', header: 'Satuan', className: 'text-center', render: v => <span style={{ color: '#6b7689' }}>{v}</span> },
    {
      key: 'restock', header: 'Restock', className: 'text-right',
      render: v => (
        <span style={{ ...MONO, color: v > 0 ? '#15803d' : '#9aa3b0' }}>
          {v > 0 ? `+${v}` : '—'}
        </span>
      ),
    },
    {
      key: 'penyesuaian', header: 'Penyesuaian', className: 'text-right',
      render: v => (
        <span style={{ ...MONO, color: v > 0 ? '#15803d' : v < 0 ? '#c0341b' : '#9aa3b0' }}>
          {v > 0 ? `+${v}` : v < 0 ? v : '—'}
        </span>
      ),
    },
    {
      key: 'permintaan', header: 'Permintaan', className: 'text-right',
      render: v => (
        <span style={{ ...MONO, color: v > 0 ? '#c0341b' : '#9aa3b0' }}>
          {v > 0 ? `−${v}` : '—'}
        </span>
      ),
    },
    {
      key: 'netChange', header: 'Net', className: 'text-right',
      render: v => (
        <span style={{
          ...MONO, fontWeight: 700,
          color: v > 0 ? '#15803d' : v < 0 ? '#c0341b' : '#9aa3b0',
        }}>
          {v > 0 ? `+${v}` : v === 0 ? '0' : v}
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Laporan Mutasi Stok"
        subtitle="Riwayat seluruh mutasi stok: restock, penyesuaian, dan permintaan"
        action={
          <BtnOutline onClick={() => exportCsv(
            `laporan-mutasi-${applied.from}-${applied.to}.csv`,
            [
              { label: 'Kode',        key: 'kodeBarang' },
              { label: 'Nama Barang', key: 'namaBarang' },
              { label: 'Satuan',      key: 'satuan' },
              { label: 'Restock',     key: 'restock' },
              { label: 'Penyesuaian', key: 'penyesuaian' },
              { label: 'Permintaan',  key: row => row.permintaan > 0 ? `-${row.permintaan}` : '0' },
              { label: 'Net',         key: row => row.netChange > 0 ? `+${row.netChange}` : row.netChange },
            ],
            items,
          )}>
            <Download size={14} /> Ekspor
          </BtnOutline>
        }
      />

      {/* Date range */}
      <div style={{
        background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
        padding: '20px 22px', marginBottom: '20px',
        display: 'flex', alignItems: 'flex-end', gap: '16px', flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>Dari</label>
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={inputStyle} onFocus={focus} onBlur={blur} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
          <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>Sampai</label>
          <input type="date" value={to} min={from} onChange={e => setTo(e.target.value)} style={inputStyle} onFocus={focus} onBlur={blur} />
        </div>
        {applied.from && (
          <p style={{ margin: '0 0 2px', fontSize: '13px', color: '#6b7689', flex: 1 }}>
            Periode:{' '}
            <b style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0e1726', fontWeight: 600 }}>
              {new Date(applied.from).toLocaleDateString('id-ID')} – {new Date(applied.to).toLocaleDateString('id-ID')}
            </b>
          </p>
        )}
        <button
          onClick={() => setApplied({ from, to })}
          style={{
            height: '42px', padding: '0 20px', borderRadius: '10px', border: 'none',
            background: '#0e1726', color: '#fff', fontSize: '13.5px', fontWeight: 600,
            cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0,
            transition: 'background .15s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#1f2b41'}
          onMouseLeave={e => e.currentTarget.style.background = '#0e1726'}
        >
          Terapkan
        </button>
      </div>

      {/* KPI row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '16px', marginBottom: '20px' }}>
        {/* Total Log */}
        <div style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', padding: '18px 18px 16px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
            <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: '#6b7689' }}>Total Log</span>
            <span style={{ width: '34px', height: '34px', borderRadius: '9px', display: 'grid', placeItems: 'center', background: '#eef1f6', color: '#3c4658' }}>
              <History size={18} />
            </span>
          </div>
          <div style={{ fontSize: '30px', fontWeight: 800, letterSpacing: '-.02em', marginTop: '12px', lineHeight: 1, fontFamily: "'JetBrains Mono', monospace", color: '#0e1726' }}>
            {summary.totalLog ?? '—'}
          </div>
          <div style={{ fontSize: '12px', color: '#6b7689', marginTop: '8px' }}>Seluruh transaksi</div>
        </div>
        {/* Per-jenis KPI */}
        {Object.entries(JENIS_META).map(([jenis, { label, tintBg, tintColor, Icon }]) => (
          <div key={jenis} style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', padding: '18px 18px 16px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
              <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: '#6b7689' }}>{label}</span>
              <span style={{ width: '34px', height: '34px', borderRadius: '9px', display: 'grid', placeItems: 'center', background: tintBg, color: tintColor }}>
                <Icon size={18} />
              </span>
            </div>
            <div style={{ fontSize: '30px', fontWeight: 800, letterSpacing: '-.02em', marginTop: '12px', lineHeight: 1, fontFamily: "'JetBrains Mono', monospace", color: '#0e1726' }}>
              {byJenis[jenis]?.count ?? '—'}
            </div>
            <div style={{ fontSize: '12px', color: '#6b7689', marginTop: '8px' }}>
              net <span style={{ fontFamily: "'JetBrains Mono', monospace", color: (byJenis[jenis]?.totalChange ?? 0) < 0 ? '#c0341b' : '#15803d' }}>
                {(byJenis[jenis]?.totalChange ?? 0) > 0 ? '+' : ''}{byJenis[jenis]?.totalChange ?? 0}
              </span>
            </div>
          </div>
        ))}
      </div>

      <DataTable
        columns={columns}
        data={items}
        loading={isLoading}
        emptyTitle="Tidak ada mutasi stok"
        emptyDescription="Belum ada transaksi stok dalam periode ini"
        page={1}
        totalPages={1}
      />
    </>
  )
}
