import { useState } from 'react'
import { Download, History, ClipboardList, TrendingUp, SlidersHorizontal, User, Truck } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { DataTable } from '@/components/shared/DataTable'
import { BtnOutline, CodePill } from '@/components/shared/GatkUI'
import { useLaporanMutasi } from '@/hooks/useLaporan'
import { exportCsv } from '@/utils/exportCsv'

function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: '2-digit', year: 'numeric' })
}

function fmtNum(v) {
  if (v == null) return '—'
  return v.toLocaleString('id-ID')
}

const now = new Date()
const DEF_FROM = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString().slice(0, 10)
const DEF_TO   = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).toISOString().slice(0, 10)

const LIMIT = 10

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
  const [page,    setPage]    = useState(1)

  const { data, isLoading } = useLaporanMutasi({
    from: applied.from,
    to: `${applied.to}T23:59:59.999Z`,
  })

  const items   = data?.items   ?? []
  const summary = data?.summary ?? {}
  const byJenis = summary.byJenis ?? {}

  // Pagination di sisi klien: backend mengirim seluruh transaksi periode (saldo berjalan
  // dihitung berurutan), jadi tabel cukup dipotong per halaman. Ekspor CSV tetap semua baris.
  const totalPages = Math.max(1, Math.ceil(items.length / LIMIT))
  const safePage   = Math.min(page, totalPages)
  const pageItems  = items.slice((safePage - 1) * LIMIT, safePage * LIMIT)

  function focus(e) { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }
  function blur(e)  { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }

  const MONO = { fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }

  const JENIS_BADGE = {
    RESTOCK:              { label: 'Restock',     bg: '#dcf3e3', color: '#15803d' },
    PENYESUAIAN:          { label: 'Penyesuaian', bg: '#fcefcf', color: '#b45309' },
    PERMINTAAN_DISETUJUI: { label: 'Permintaan',  bg: '#e7eefe', color: '#2563eb' },
  }

  const JENIS_DESC = {
    RESTOCK:              'Stok bertambah karena restock',
    PENYESUAIAN:          'Stok disesuaikan (log stok manual)',
    PERMINTAAN_DISETUJUI: 'Stok berkurang karena pengeluaran permintaan',
  }

  const columns = [
    { key: 'kodeBarang', header: 'Kode', render: v => <CodePill>{v}</CodePill> },
    { key: 'namaBarang', header: 'Nama Barang', render: v => <span style={{ fontWeight: 600, color: '#0e1726' }}>{v}</span> },
    { key: 'satuan', header: 'Satuan', className: 'text-center', render: v => <span style={{ color: '#6b7689' }}>{v}</span> },
    {
      key: 'saldoAwal', header: 'Saldo Awal', className: 'text-right',
      render: v => <span style={{ ...MONO, color: '#3c4658' }}>{fmtNum(v)}</span>,
    },
    {
      key: 'masuk', header: 'Masuk (+)', className: 'text-right',
      render: v => (
        <span style={{ ...MONO, color: v > 0 ? '#15803d' : '#9aa3b0' }}>
          {v > 0 ? `+${fmtNum(v)}` : '—'}
        </span>
      ),
    },
    {
      key: 'keluar', header: 'Keluar (−)', className: 'text-right', style: { paddingRight: '28px' },
      render: v => (
        <span style={{ ...MONO, color: v > 0 ? '#c0341b' : '#9aa3b0' }}>
          {v > 0 ? `−${fmtNum(v)}` : '—'}
        </span>
      ),
    },
    {
      key: 'noRef', header: 'No. Ref', style: { paddingLeft: '28px' },
      render: v => v
        ? <span style={{ ...MONO, fontSize: '12px', color: '#3c4658' }}>{v}</span>
        : <span style={{ color: '#c4c9d4' }}>—</span>,
    },
    {
      key: 'jenis', header: 'Keterangan',
      render: (v, row) => {
        const badge = JENIS_BADGE[v] ?? { label: v, bg: '#eef1f6', color: '#3c4658' }
        const desc  = row.keterangan ?? JENIS_DESC[v] ?? ''
        return (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', minWidth: '180px' }}>
            <span style={{
              display: 'inline-block', padding: '2px 8px', borderRadius: '6px',
              fontSize: '11px', fontWeight: 700, letterSpacing: '.04em',
              background: badge.bg, color: badge.color, width: 'fit-content',
            }}>{badge.label}</span>
            {desc && <span style={{ fontSize: '11.5px', color: '#6b7689', lineHeight: 1.4 }}>{desc}</span>}
          </div>
        )
      },
    },
    {
      key: 'namaUser', header: 'Approver',
      render: (v, row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
          <span style={{ fontWeight: 600, color: '#0e1726', fontSize: '13px' }}>{v}</span>
          {row.divisi && (
            <span style={{
              fontSize: '10.5px', fontWeight: 700, color: '#6b7689',
              background: '#eef1f6', borderRadius: '5px', padding: '1px 6px',
              width: 'fit-content', letterSpacing: '.03em',
            }}>{row.divisi}</span>
          )}
        </div>
      ),
    },
    {
      key: 'namaPeminta', header: 'Peminta',
      render: (v, row) => v
        ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <User size={12} style={{ color: '#6b7689', flexShrink: 0 }} />
              <span style={{ fontWeight: 600, color: '#0e1726', fontSize: '13px' }}>{v}</span>
            </div>
            {row.divisiPeminta && (
              <span style={{
                fontSize: '10.5px', fontWeight: 700, color: '#2563eb',
                background: '#e7eefe', borderRadius: '5px', padding: '1px 6px',
                width: 'fit-content', letterSpacing: '.03em',
              }}>{row.divisiPeminta}</span>
            )}
          </div>
        )
        : <span style={{ color: '#c4c9d4' }}>—</span>,
    },
    {
      key: 'namaPetugas', header: 'Petugas',
      render: v => v
        ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <Truck size={12} style={{ color: '#6b7689', flexShrink: 0 }} />
            <span style={{ fontWeight: 600, color: '#0e1726', fontSize: '13px' }}>{v}</span>
          </div>
        )
        : <span style={{ color: '#c4c9d4' }}>—</span>,
    },
    {
      key: 'saldoAkhir', header: 'Saldo Akhir', className: 'text-right',
      render: v => (
        <span style={{ ...MONO, fontWeight: 700, color: v != null ? '#0e1726' : '#9aa3b0' }}>
          {fmtNum(v)}
        </span>
      ),
    },
  ]

  return (
    <>
      <PageHeader
        title="Laporan Mutasi Stok"
        subtitle="Buku besar mutasi stok per transaksi: saldo awal, masuk, keluar, dan saldo akhir"
        action={
          <BtnOutline
            disabled={items.length === 0 || isLoading}
            onClick={() => exportCsv(
              `laporan-mutasi-${applied.from}-${applied.to}.csv`,
              [
                { label: 'Tanggal',      key: row => fmtDate(row.tanggal) },
                { label: 'Kode Barang',  key: 'kodeBarang' },
                { label: 'Nama Barang',  key: 'namaBarang' },
                { label: 'Satuan',       key: 'satuan' },
                { label: 'Saldo Awal',   key: row => row.saldoAwal ?? '' },
                { label: 'Masuk (+)',    key: row => row.masuk > 0 ? row.masuk : '' },
                { label: 'Keluar (-)',   key: row => row.keluar > 0 ? row.keluar : '' },
                { label: 'No. Ref',      key: row => row.noRef ?? '' },
                { label: 'Keterangan',   key: row => row.keterangan ?? (JENIS_DESC[row.jenis] ?? row.jenis) },
                { label: 'Approver',     key: 'namaUser' },
                { label: 'Peminta',      key: row => row.namaPeminta   ?? '' },
                { label: 'Divisi Staff', key: row => row.divisiPeminta ?? '' },
                { label: 'Petugas',      key: row => row.namaPetugas   ?? '' },
                { label: 'Saldo Akhir',  key: row => row.saldoAkhir ?? '' },
              ],
              items,
            )}
          >
            <Download size={14} /> Ekspor CSV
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
          onClick={() => { setApplied({ from, to }); setPage(1) }}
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
        data={pageItems}
        loading={isLoading}
        emptyTitle="Tidak ada mutasi stok"
        emptyDescription="Belum ada transaksi stok dalam periode ini"
        page={safePage}
        totalPages={totalPages}
        onPageChange={setPage}
      />
    </>
  )
}
