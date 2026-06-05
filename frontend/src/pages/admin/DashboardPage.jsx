import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAdminDashboard } from '@/hooks/useDashboard'
import { usePermintaanList } from '@/hooks/usePermintaan'
import { useBarangList } from '@/hooks/useBarang'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { PermintaanDetailDialog } from '@/components/shared/PermintaanDetailDialog'
import {
  Boxes, Package, AlertTriangle, Clock,
  TrendingDown, TrendingUp, SlidersHorizontal,
} from 'lucide-react'

// ── KPI Card ─────────────────────────────────────────────────
function KpiCard({ label, value, tintBg, tintColor, Icon, foot, loading }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
      padding: '18px 18px 16px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <span style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '.1em', textTransform: 'uppercase', color: '#6b7689' }}>
          {label}
        </span>
        <span style={{
          width: '34px', height: '34px', borderRadius: '9px',
          display: 'grid', placeItems: 'center', flexShrink: 0,
          background: tintBg, color: tintColor,
        }}>
          <Icon size={18} />
        </span>
      </div>
      {loading
        ? <div style={{ height: '32px', width: '80px', background: '#f7f9fb', borderRadius: '8px', marginTop: '12px' }} />
        : <div style={{ fontSize: '30px', fontWeight: 800, letterSpacing: '-.02em', marginTop: '12px', lineHeight: 1, fontFamily: "'JetBrains Mono', monospace", color: '#0e1726' }}>
            {value ?? 0}
          </div>
      }
      {foot && <div style={{ fontSize: '12px', color: '#6b7689', marginTop: '8px' }}>{foot}</div>}
    </div>
  )
}

// ── Card primitives ──────────────────────────────────────────
function Card({ children, style }) {
  return (
    <div style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)', ...style }}>
      {children}
    </div>
  )
}
function CardHead({ title, sub, right }) {
  return (
    <div style={{ padding: '18px 22px', borderBottom: '1px solid #eef1f5', display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, letterSpacing: '-.01em', color: '#0e1726' }}>{title}</h3>
        {sub && <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b7689' }}>{sub}</p>}
      </div>
      {right && <div style={{ marginLeft: 'auto', flexShrink: 0, display: 'flex', alignItems: 'center' }}>{right}</div>}
    </div>
  )
}

// ── Sparkline bar chart ──────────────────────────────────────
const WEEK_LABELS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']

function Sparkline({ data = [] }) {
  const values = data.length === 7 ? data : Array(7).fill(0)
  const maxVal  = Math.max(...values, 1)
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: '5px', height: '80px' }}>
        {values.map((v, i) => (
          <div
            key={i}
            style={{
              flex: 1, borderRadius: '4px 4px 2px 2px', minHeight: '4px',
              height: `${Math.round((v / maxVal) * 100)}%`,
              background: '#e7eefe',
              transition: 'background .15s',
              cursor: 'default',
            }}
            title={`${WEEK_LABELS[i]}: ${v} unit`}
            onMouseEnter={e => e.currentTarget.style.background = '#2563eb'}
            onMouseLeave={e => e.currentTarget.style.background = '#e7eefe'}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: '5px', marginTop: '8px' }}>
        {WEEK_LABELS.map(d => (
          <span key={d} style={{ flex: 1, textAlign: 'center', fontSize: '10px', color: '#98a2b3' }}>{d}</span>
        ))}
      </div>
    </div>
  )
}

// ── Activity row ─────────────────────────────────────────────
function ActRow({ bg, color, Icon, title, sub, value, valueColor, unit }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '13px', padding: '14px 0', borderBottom: '1px solid #eef1f5' }}>
      <span style={{ width: '36px', height: '36px', borderRadius: '9px', background: bg, color, display: 'grid', placeItems: 'center', flexShrink: 0 }}>
        <Icon size={18} />
      </span>
      <div style={{ flex: 1 }}>
        <b style={{ fontWeight: 600, fontSize: '14px', color: '#0e1726' }}>{title}</b>
        <span style={{ display: 'block', fontSize: '12px', color: '#6b7689', marginTop: '1px' }}>{sub}</span>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: '13.5px', color: valueColor ?? '#6b7689' }}>
          {value}
        </div>
        <div style={{ fontSize: '11.5px', color: '#6b7689' }}>{unit}</div>
      </div>
    </div>
  )
}

const MOVEMENT_CONFIG = [
  { key: 'PERMINTAAN_DISETUJUI', label: 'Permintaan Disetujui', sub: 'Stok keluar ke divisi',      Icon: TrendingDown,      color: '#c0341b', bg: '#fce4df', negative: true },
  { key: 'RESTOCK',              label: 'Restock Masuk',        sub: 'Penambahan stok gudang',    Icon: TrendingUp,        color: '#15803d', bg: '#dcf3e3', negative: false },
  { key: 'PENYESUAIAN',          label: 'Penyesuaian',          sub: 'Koreksi stok manual',       Icon: SlidersHorizontal, color: '#1d6fb8', bg: '#dceefb', negative: false },
]

// ── Page ─────────────────────────────────────────────────────
export default function DashboardPage() {
  const navigate = useNavigate()
  const [selectedPermintaanId, setSelectedPermintaanId] = useState(null)
  const { data, isLoading, isError } = useAdminDashboard()

  const { data: pendingData, isLoading: loadingPending } = usePermintaanList({
    status: 'MENUNGGU_ADMIN', limit: 4, page: 1,
  })
  const { data: barangData, isLoading: loadingBarang } = useBarangList({ limit: 100 })

  const inv  = data?.inventory
  const perm = data?.permintaan
  const sm   = data?.stockMovement

  // Top 3 items closest to / below minimum stock
  const lowStockItems = (barangData?.data ?? [])
    .filter(it => it.stok <= it.stokMinimum * 3)
    .sort((a, b) => (a.stok / (a.stokMinimum || 1)) - (b.stok / (b.stokMinimum || 1)))
    .slice(0, 3)

  const pendingItems = pendingData?.items ?? []

  const weeklyFlow = sm?.weeklyFlow ?? Array(7).fill(0)
  const totalUnitsOut = sm?.totalUnitsOut ?? 0

  // Net stock change for "Total Unit Stok" footer
  const byJenis = sm?.byJenis ?? {}
  const netChange = Object.values(byJenis).reduce((s, r) => s + (r.totalChange ?? 0), 0)

  function stockStatus(stok, min) {
    if (stok <= 0)   return 'Habis'
    if (stok <= min) return 'Menipis'
    return 'Normal'
  }
  function progressColor(stok, min) {
    const st = stockStatus(stok, min)
    if (st === 'Habis')   return '#c0341b'
    if (st === 'Menipis') return '#b45309'
    return '#15803d'
  }

  const today = new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })

  return (
    <>
      <PageHeader title="Dashboard" subtitle={`Ringkasan aktivitas gudang ATK — ${today}`} />

      {isError && (
        <div style={{ marginBottom: '16px', padding: '12px 16px', borderRadius: '10px', background: '#fce4df', border: '1px solid #f4c2b8', color: '#c0341b', fontSize: '13.5px' }}>
          Gagal memuat data dashboard. Coba muat ulang halaman.
        </div>
      )}

      {/* ── 4 KPI cards ── */}
      <div className="gatk-kpi-grid">
        <KpiCard
          label="Total SKU"
          value={inv?.skuCount}
          tintBg="#e7eefe" tintColor="#2563eb"
          Icon={Boxes}
          loading={isLoading}
          foot="Jenis barang terdaftar"
        />
        <KpiCard
          label="Total Unit Stok"
          value={inv?.totalUnit}
          tintBg="#eef1f6" tintColor="#3c4658"
          Icon={Package}
          loading={isLoading}
          foot={
            !isLoading && netChange !== 0
              ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  {netChange > 0
                    ? <TrendingUp size={12} style={{ color: '#15803d' }} />
                    : <TrendingDown size={12} style={{ color: '#c0341b' }} />}
                  <span style={{ color: netChange > 0 ? '#15803d' : '#c0341b', fontWeight: 600 }}>
                    {netChange > 0 ? '+' : ''}{netChange}
                  </span>
                  <span style={{ color: '#6b7689' }}>minggu ini</span>
                </span>
              )
              : 'Akumulasi seluruh stok'
          }
        />
        <KpiCard
          label="Stok Menipis"
          value={inv?.lowStockCount}
          tintBg={inv?.lowStockCount ? '#fcefcf' : '#dcf3e3'}
          tintColor={inv?.lowStockCount ? '#b45309' : '#15803d'}
          Icon={AlertTriangle}
          loading={isLoading}
          foot={inv?.lowStockCount ? 'Perlu restock' : 'Semua aman'}
        />
        <KpiCard
          label="Menunggu Persetujuan"
          value={perm?.pendingCount}
          tintBg="#fce4df" tintColor="#c0341b"
          Icon={Clock}
          loading={isLoading}
          foot="Permintaan perlu direview"
        />
      </div>

      {/* ── Two-column content ── */}
      <div className="gatk-two-col">

        {/* Left: Pergerakan Stok */}
        <Card>
          <CardHead
            title="Pergerakan Stok"
            sub={`Unit keluar — ${sm?.windowDays ?? 7} hari terakhir`}
            right={
              <span style={{
                display: 'inline-flex', alignItems: 'center', height: '23px', padding: '0 9px',
                borderRadius: '999px', fontSize: '11.5px', fontWeight: 600,
                background: '#eef1f6', color: '#3c4658', border: '1px solid #dfe4ec',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {totalUnitsOut} unit
              </span>
            }
          />
          <div style={{ padding: '20px 22px 6px' }}>
            {isLoading
              ? <div style={{ height: '80px', background: '#f7f9fb', borderRadius: '8px' }} />
              : <Sparkline data={weeklyFlow} />
            }
          </div>
          <div style={{ padding: '0 22px 14px' }}>
            {isLoading
              ? <LoadingSkeleton variant="list" />
              : MOVEMENT_CONFIG.map(({ key, label, sub, Icon, color, bg, negative }) => {
                  const row = sm?.byJenis?.[key] ?? { count: 0, totalChange: 0 }
                  const val = row.totalChange ?? 0
                  const display = negative
                    ? (val < 0 ? `${val} unit` : `0 unit`)
                    : (val > 0 ? `+${val} unit` : `${val} unit`)
                  const valueColor = negative && val < 0 ? '#c0341b' : val > 0 ? '#15803d' : '#6b7689'
                  return (
                    <ActRow
                      key={key}
                      bg={bg} color={color} Icon={Icon}
                      title={label} sub={sub}
                      value={display}
                      valueColor={valueColor}
                      unit={`${row.count} transaksi`}
                    />
                  )
                })
            }
          </div>
        </Card>

        {/* Right: stacked cards */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

          {/* Perlu Tindakan */}
          <Card>
            <CardHead
              title="Perlu Tindakan"
              sub={`${perm?.pendingCount ?? 0} permintaan menunggu persetujuan`}
              right={
                <button
                  onClick={() => navigate('/admin/permintaan')}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: '5px',
                    padding: '6px 12px', borderRadius: '9px', border: 0,
                    background: 'transparent', cursor: 'pointer',
                    fontSize: '13px', fontWeight: 500, color: '#6b7689',
                    transition: 'background .14s, color .14s', fontFamily: 'inherit',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = '#f7f9fb'; e.currentTarget.style.color = '#0e1726' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b7689' }}
                >
                  Lihat semua →
                </button>
              }
            />
            <div style={{ padding: '6px 22px 14px' }}>
              {loadingPending
                ? <LoadingSkeleton variant="list" />
                : pendingItems.length === 0
                  ? (
                    <div style={{ textAlign: 'center', padding: '24px 0', color: '#98a2b3', fontSize: '13px' }}>
                      Tidak ada permintaan yang menunggu
                    </div>
                  )
                  : pendingItems.map(r => (
                    <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 0', borderBottom: '1px solid #eef1f5' }}>
                      <span style={{
                        fontFamily: "'JetBrains Mono', monospace", fontWeight: 600, fontSize: '12.5px',
                        color: '#1c46c4', background: '#e7eefe', padding: '3px 8px', borderRadius: '6px', flexShrink: 0,
                      }}>
                        {r.kodePermintaan}
                      </span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ fontWeight: 600, fontSize: '13.5px', color: '#0e1726', display: 'block' }}>
                          {r.peminta?.nama ?? '—'}
                        </b>
                        <span style={{ display: 'block', fontSize: '12px', color: '#6b7689', marginTop: '1px' }}>
                          {r.peminta?.divisi}
                          {r.itemCount != null ? ` · ${r.itemCount} item` : ''}
                          {r.createdAt ? ` · ${new Date(r.createdAt).toLocaleDateString('id-ID')}` : ''}
                        </span>
                      </div>
                      <button
                        onClick={() => setSelectedPermintaanId(r.id)}
                        style={{
                          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                          height: '33px', padding: '0 12px', borderRadius: '8px', border: 'none',
                          background: '#2563eb', color: '#fff', fontSize: '12.5px', fontWeight: 600,
                          cursor: 'pointer', flexShrink: 0, fontFamily: 'inherit', transition: 'background .15s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = '#1d4fd7'}
                        onMouseLeave={e => e.currentTarget.style.background = '#2563eb'}
                      >
                        Detail
                      </button>
                    </div>
                  ))
              }
            </div>
          </Card>

          {/* Stok Perlu Perhatian */}
          <Card>
            <CardHead title="Stok Perlu Perhatian" sub="Barang mendekati / di bawah stok minimum" />
            <div style={{ padding: '6px 22px 16px' }}>
              {loadingBarang
                ? <LoadingSkeleton variant="list" />
                : lowStockItems.length === 0
                  ? (
                    <div style={{ textAlign: 'center', padding: '24px 0', color: '#98a2b3', fontSize: '13px' }}>
                      Semua stok dalam kondisi aman
                    </div>
                  )
                  : lowStockItems.map(it => {
                    const ratio = Math.min(100, Math.round((it.stok / ((it.stokMinimum || 1) * 3)) * 100))
                    const pColor = progressColor(it.stok, it.stokMinimum)
                    return (
                      <div key={it.id} style={{ padding: '12px 0', borderBottom: '1px solid #eef1f5' }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                          <div>
                            <b style={{ fontWeight: 600, fontSize: '13.5px', color: '#0e1726' }}>{it.namaBarang}</b>
                            {' '}
                            <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '12px', color: '#6b7689' }}>{it.kodeBarang}</span>
                          </div>
                          <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px', whiteSpace: 'nowrap' }}>
                            <b style={{ color: '#0e1726' }}>{it.stok}</b>
                            <span style={{ color: '#6b7689' }}> / min {it.stokMinimum}</span>
                          </div>
                        </div>
                        <div style={{ height: '7px', borderRadius: '999px', background: '#e4e8ee', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${ratio}%`, borderRadius: '999px', background: pColor, transition: 'width .3s' }} />
                        </div>
                      </div>
                    )
                  })
              }
            </div>
          </Card>

        </div>
      </div>

      <PermintaanDetailDialog
        id={selectedPermintaanId}
        open={!!selectedPermintaanId}
        onOpenChange={open => !open && setSelectedPermintaanId(null)}
      />
    </>
  )
}
