import { useState } from 'react'
import { Download, Layers, TrendingDown } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { BtnOutline, CodePill } from '@/components/shared/GatkUI'
import { useLaporanPengeluaran } from '@/hooks/useLaporan'
import { exportCsv } from '@/utils/exportCsv'

const now = new Date()
const DEF_FROM = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10)
const DEF_TO   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).toISOString().slice(0, 10)

function fmtPeriod(from, to) {
  if (!from || !to) return null
  const d1 = new Date(from)
  const d2 = new Date(to)
  const days = Math.round((d2 - d1) / 86400000) + 1
  const s1 = d1.toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })
  const s2 = d2.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
  return `${s1} – ${s2} · ${days} hari`
}

const inputStyle = {
  height: '40px', padding: '0 12px', borderRadius: '9px',
  border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
  fontSize: '13.5px', outline: 'none', fontFamily: 'inherit',
  transition: 'border-color .14s, box-shadow .14s', width: '180px',
}


function KpiCard({ label, value, Icon, tintBg, tintColor, foot }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
      padding: '18px 18px 16px',
      boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.1em', color: '#6b7689' }}>
          {label}
        </span>
        <span style={{ width: '34px', height: '34px', borderRadius: '9px', display: 'grid', placeItems: 'center', background: tintBg, color: tintColor, flexShrink: 0 }}>
          <Icon size={18} />
        </span>
      </div>
      <div style={{ fontSize: '30px', fontWeight: 800, letterSpacing: '-.02em', marginTop: '12px', lineHeight: 1, fontFamily: "'JetBrains Mono', monospace", color: '#0e1726' }}>
        {value ?? '—'}
      </div>
      <div style={{ fontSize: '12px', color: '#6b7689', marginTop: '8px' }}>{foot}</div>
    </div>
  )
}

export default function LaporanPengeluaranPage() {
  const [from,    setFrom]    = useState(DEF_FROM)
  const [to,      setTo]      = useState(DEF_TO)
  const [applied, setApplied] = useState({ from: DEF_FROM, to: DEF_TO })

  const { data, isLoading } = useLaporanPengeluaran({
    from: applied.from,
    to: `${applied.to}T23:59:59.999Z`,
  })

  const items   = data?.items   ?? []
  const summary = data?.summary ?? {}

  function handleEkspor() {
    exportCsv(
      `laporan-pengeluaran_${applied.from}_${applied.to}.csv`,
      [
        { label: 'No',           key: (_, i) => i + 1 },
        { label: 'Kode Barang',  key: 'kodeBarang' },
        { label: 'Nama Barang',  key: 'namaBarang' },
        { label: 'Kategori',     key: row => row.kategori ?? '' },
        { label: 'Satuan',       key: 'satuan' },
        { label: 'Total Keluar', key: 'totalKeluar' },
      ],
      items,
    )
  }

  function focus(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
  function blur(e)  { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

  const MONO = { fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }

  const columns = [
    {
      key: '_no', header: '#', className: 'text-center',
      render: (_, __, i) => <span style={{ color: '#98a2b3', ...MONO, fontSize: '12.5px' }}>{i + 1}</span>,
    },
    { key: 'kodeBarang', header: 'Kode', render: v => <CodePill>{v}</CodePill> },
    { key: 'namaBarang', header: 'Nama Barang', render: v => <span style={{ fontWeight: 600, color: '#0e1726' }}>{v}</span> },
    { key: 'kategori',   header: 'Kategori',    render: v => <span style={{ color: '#6b7689' }}>{v ?? '—'}</span> },
    { key: 'satuan',     header: 'Satuan',      render: v => <span style={{ color: '#6b7689' }}>{v}</span> },
    {
      key: 'totalKeluar', header: 'Total Keluar', className: 'text-right',
      render: v => <span style={{ ...MONO, color: '#c0341b', fontSize: '13.5px' }}>{v}</span>,
    },
  ]

  return (
    <>
      <PageHeader
        title="Laporan Pengeluaran"
        subtitle="Rekap pengeluaran ATK berdasarkan permintaan yang disetujui"
        action={
          <BtnOutline onClick={handleEkspor} disabled={items.length === 0 || isLoading}>
            <Download size={14} /> Ekspor CSV
          </BtnOutline>
        }
      />

      {/* Date range filter */}
      <div style={{
        background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
        padding: '18px 22px', marginBottom: '20px',
        display: 'flex', alignItems: 'flex-end', gap: '20px', flexWrap: 'wrap',
      }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>Dari</label>
          <input type="date" value={from} onChange={e => setFrom(e.target.value)} style={inputStyle} onFocus={focus} onBlur={blur} />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>Sampai</label>
          <input type="date" value={to} min={from} onChange={e => setTo(e.target.value)} style={inputStyle} onFocus={focus} onBlur={blur} />
        </div>
        {applied.from && (
          <p style={{ margin: '0 0 2px', fontSize: '13px', color: '#6b7689', flex: 1 }}>
            Periode:{' '}
            <b style={{ fontFamily: "'JetBrains Mono', monospace", color: '#0e1726', fontWeight: 600 }}>
              {fmtPeriod(applied.from, applied.to)}
            </b>
          </p>
        )}
        <button
          onClick={() => setApplied({ from, to })}
          style={{
            height: '40px', padding: '0 20px', borderRadius: '10px', border: 'none',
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

      {/* KPI cards */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', maxWidth: '680px', marginBottom: '20px' }}>
        <KpiCard
          label="Total Jenis Barang"
          value={summary.totalBarang}
          Icon={Layers}
          tintBg="#e7eefe" tintColor="#2563eb"
          foot="Barang keluar periode ini"
        />
        <KpiCard
          label="Total Unit Keluar"
          value={summary.totalUnitKeluar}
          Icon={TrendingDown}
          tintBg="#fce4df" tintColor="#c0341b"
          foot="Sepanjang periode"
        />
      </div>

      <DataTable
        columns={columns}
        data={items}
        loading={isLoading}
        emptyTitle="Tidak ada pengeluaran"
        emptyDescription="Belum ada permintaan yang disetujui dalam periode ini"
        page={1}
        totalPages={1}
      />
    </>
  )
}
