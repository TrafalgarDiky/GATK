import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useAdminDashboard } from '@/hooks/useDashboard'
import { usePermintaanList } from '@/hooks/usePermintaan'
import { useBarangList } from '@/hooks/useBarang'
import { useUsers, useVerifyUser, useRejectUser } from '@/hooks/useUsers'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { PermintaanDetailDialog } from '@/components/shared/PermintaanDetailDialog'
import {
  Boxes, Package, AlertTriangle, CheckCircle2, UserPlus,
  TrendingDown, TrendingUp, SlidersHorizontal,
} from 'lucide-react'

// ── KPI Card ─────────────────────────────────────────────────
function KpiCard({ label, value, tintBg, tintColor, Icon, foot, loading, onClick, valueColor }) {
  const [hov, setHov] = useState(false)
  const clickable = !!onClick
  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: '#fff',
        border: `1px solid ${hov && clickable ? '#2563eb50' : '#e4e8ee'}`,
        borderRadius: '13px',
        padding: '18px 18px 16px',
        boxShadow: hov && clickable
          ? '0 4px 14px rgba(37,99,235,.12), 0 1px 3px rgba(14,23,38,.04)'
          : '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
        cursor: clickable ? 'pointer' : 'default',
        transition: 'box-shadow .15s, border-color .15s, transform .12s',
        transform: hov && clickable ? 'translateY(-1px)' : 'none',
        userSelect: 'none',
      }}
    >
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
        : <div style={{
            fontSize: '30px', fontWeight: 800, letterSpacing: '-.02em', marginTop: '12px', lineHeight: 1,
            fontFamily: "'JetBrains Mono', monospace",
            color: valueColor ?? '#0e1726',
          }}>
            {value ?? 0}
          </div>
      }
      {foot && <div style={{ fontSize: '12px', color: '#6b7689', marginTop: '8px' }}>{foot}</div>}
      {clickable && (
        <div style={{
          marginTop: '10px', fontSize: '11.5px', fontWeight: 600,
          color: hov ? '#2563eb' : '#98a2b3',
          transition: 'color .15s',
          letterSpacing: '.01em',
        }}>
          Lihat detail →
        </div>
      )}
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

// ── Grouped bar chart (Inflow green / Outflow red) ──────────
function buildDateLabels(days) {
  const labels = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000)
    labels.push(`${d.getDate()}/${d.getMonth() + 1}`)
  }
  return labels
}

const CHART_H = 140

const BAR_ANIM = `
@keyframes gatkBarGrow {
  from { transform: scaleY(0); opacity: 0; }
  to   { transform: scaleY(1); opacity: 1; }
}
`

function niceMax(raw) {
  if (raw <= 0) return 10
  const exp  = Math.pow(10, Math.floor(Math.log10(raw)))
  const frac = raw / exp
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10
  return nice * exp
}

function GroupedBarChart({ restockData = [], outflowData = [], penyesuaianData = [], days = 7 }) {
  const n = days
  const r = restockData.length === n     ? restockData     : Array(n).fill(0)
  const o = outflowData.length === n     ? outflowData     : Array(n).fill(0)
  const p = penyesuaianData.length === n ? penyesuaianData : Array(n).fill(0)
  const rawMax = Math.max(...r, ...o, ...p, 1)
  const maxVal = niceMax(rawMax)
  const labels = buildDateLabels(n)
  const step   = n <= 7 ? 1 : n <= 14 ? 2 : 5

  // Y-axis: 4 ticks (0, 25%, 50%, 75%, 100%)
  const Y_TICKS = 4
  const yTicks  = Array.from({ length: Y_TICKS + 1 }, (_, i) => Math.round((maxVal / Y_TICKS) * i))

  const bar = (val, activeColor, emptyColor, tip, delay) => {
    const h = val > 0 ? Math.max(3, Math.round((val / maxVal) * CHART_H)) : 2
    return (
      <div
        title={tip}
        style={{
          flex: 1, borderRadius: '3px 3px 1px 1px',
          height: `${h}px`,
          background: val > 0 ? activeColor : emptyColor,
          cursor: 'default',
          transformOrigin: 'bottom',
          animation: `gatkBarGrow 0.45s cubic-bezier(0.22, 1, 0.36, 1) ${delay}s both`,
          transition: 'opacity .15s',
        }}
        onMouseEnter={e => { if (val > 0) e.currentTarget.style.opacity = '.7' }}
        onMouseLeave={e => e.currentTarget.style.opacity = '1'}
      />
    )
  }

  return (
    <div>
      <style>{BAR_ANIM}</style>

      {/* Chart area: Y-axis + bars */}
      <div style={{ display: 'flex', gap: '6px' }}>

        {/* Y-axis labels */}
        <div style={{
          display: 'flex', flexDirection: 'column-reverse', justifyContent: 'space-between',
          height: `${CHART_H}px`, flexShrink: 0, paddingBottom: '1px',
        }}>
          {yTicks.map(tick => (
            <span key={tick} style={{
              fontSize: '9px', color: '#b0b8c8', lineHeight: 1,
              textAlign: 'right', minWidth: '24px', fontFamily: "'JetBrains Mono', monospace",
            }}>
              {tick}
            </span>
          ))}
        </div>

        {/* Bars + grid lines */}
        <div style={{ flex: 1, position: 'relative' }}>
          {/* Horizontal grid lines */}
          {yTicks.map((tick, i) => (
            <div key={tick} style={{
              position: 'absolute', left: 0, right: 0,
              bottom: `${(tick / maxVal) * CHART_H}px`,
              borderTop: i === 0
                ? '1px solid #c8d0dc'
                : '1px dashed #e4e8ee',
              pointerEvents: 'none',
            }} />
          ))}

          {/* Bars */}
          <div key={days} style={{ display: 'flex', alignItems: 'flex-end', gap: n > 14 ? '2px' : '4px', height: `${CHART_H}px`, position: 'relative', zIndex: 1 }}>
            {r.map((rv, i) => {
              const ov   = o[i] ?? 0
              const pv   = p[i] ?? 0
              const lbl  = labels[i]
              const base = i * 0.03
              return (
                <div key={i} style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: '1px' }}>
                  {bar(rv, '#16a34a', '#d1fae5', `${lbl}: +${rv} unit restock`,    base)}
                  {bar(ov, '#dc2626', '#fee2e2', `${lbl}: -${ov} unit keluar`,      base + 0.02)}
                  {bar(pv, '#2563eb', '#dbeafe', `${lbl}: +${pv} unit penyesuaian`, base + 0.04)}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* X-axis labels — offset to align with bars (past the Y-axis column) */}
      <div style={{ display: 'flex', gap: '6px', marginTop: '5px' }}>
        <div style={{ minWidth: '30px', flexShrink: 0 }} />
        <div style={{ flex: 1, display: 'flex', gap: n > 14 ? '2px' : '4px' }}>
          {labels.map((lbl, i) => (
            <span
              key={i}
              style={{
                flex: 1, textAlign: 'center', fontSize: '9.5px', color: '#98a2b3',
                visibility: i % step === 0 || i === n - 1 ? 'visible' : 'hidden',
              }}
            >
              {lbl}
            </span>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div style={{ display: 'flex', gap: '16px', marginTop: '10px', flexWrap: 'wrap' }}>
        {[
          { color: '#16a34a', label: 'Restock Masuk' },
          { color: '#dc2626', label: 'Keluar (Permintaan)' },
          { color: '#2563eb', label: 'Penyesuaian' },
        ].map(({ color, label }) => (
          <span key={label} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ width: '10px', height: '10px', borderRadius: '2px', background: color, display: 'inline-block', flexShrink: 0 }} />
            <span style={{ fontSize: '11.5px', color: '#6b7689' }}>{label}</span>
          </span>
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
  const qc = useQueryClient()
  const [selectedPermintaanId, setSelectedPermintaanId] = useState(null)
  const [activeTab, setActiveTab]   = useState('barang')
  const [actionTab, setActionTab]   = useState('approval')
  const [chartDays, setChartDays]   = useState(7)
  const { data, isLoading, isError } = useAdminDashboard(chartDays)

  const { data: pendingData, isLoading: loadingPending } = usePermintaanList({
    status: 'MENUNGGU_ADMIN', limit: 4, page: 1,
  })
  const { data: barangData, isLoading: loadingBarang } = useBarangList({ limit: 100 })
  const { data: pendingUsersData, isLoading: loadingUsers } = useUsers({
    statusAkun: 'BELUM_VERIFIKASI', limit: 5, page: 1,
  })
  const pendingUsers      = pendingUsersData?.items ?? []
  const pendingUsersCount = pendingUsersData?.meta?.total ?? pendingUsers.length

  const verifyUser = useVerifyUser()
  const rejectUser = useRejectUser()

  function handleVerify(id) {
    verifyUser.mutate(id, {
      onSuccess: () => qc.invalidateQueries({ queryKey: ['notif'] }),
    })
  }
  function handleReject(id) {
    rejectUser.mutate(id, {
      onSuccess: () => qc.invalidateQueries({ queryKey: ['notif'] }),
    })
  }

  const inv  = data?.inventory
  const perm = data?.permintaan
  const sm   = data?.stockMovement

  // Top 3 items closest to / below minimum stock
  const lowStockItems = (barangData?.data ?? [])
    .filter(it => it.stok <= it.stokMinimum * 3)
    .sort((a, b) => (a.stok / (a.stokMinimum || 1)) - (b.stok / (b.stokMinimum || 1)))
    .slice(0, 5)

  const pendingItems = pendingData?.items ?? []

  const weeklyFlowRestock     = sm?.weeklyFlowRestock     ?? Array(chartDays).fill(0)
  const weeklyFlowOutflow     = sm?.weeklyFlowOutflow     ?? Array(chartDays).fill(0)
  const weeklyFlowPenyesuaian = sm?.weeklyFlowPenyesuaian ?? Array(chartDays).fill(0)
  const totalUnitsOut = sm?.totalUnitsOut ?? 0

  const restockIn      = sm?.byJenis?.RESTOCK?.totalChange ?? 0
  const completedCount = data?.delivery?.completedCount ?? 0
  const topBarang = data?.topBarang ?? []
  const topStaf   = data?.topStaf   ?? []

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
          onClick={() => navigate('/admin/barang')}
        />
        <KpiCard
          label="Total Unit Stok"
          value={inv?.totalUnit}
          tintBg="#eef1f6" tintColor="#3c4658"
          Icon={Package}
          loading={isLoading}
          foot={
            !isLoading && restockIn > 0
              ? (
                <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <TrendingUp size={12} style={{ color: '#15803d' }} />
                  <span style={{ color: '#15803d', fontWeight: 600 }}>+{restockIn}</span>
                  <span style={{ color: '#6b7689' }}>unit masuk minggu ini</span>
                </span>
              )
              : 'Akumulasi seluruh stok'
          }
          onClick={() => navigate('/admin/laporan/stok')}
        />
        <KpiCard
          label="Stok Menipis"
          value={inv?.lowStockCount}
          valueColor={inv?.lowStockCount ? '#c0341b' : '#0e1726'}
          tintBg={inv?.lowStockCount ? '#fce4df' : '#dcf3e3'}
          tintColor={inv?.lowStockCount ? '#c0341b' : '#15803d'}
          Icon={AlertTriangle}
          loading={isLoading}
          foot={inv?.lowStockCount ? 'Perlu restock segera' : 'Semua aman'}
          onClick={() => navigate('/admin/laporan/stok?sort=low')}
        />
        <KpiCard
          label="Selesai Minggu Ini"
          value={completedCount}
          tintBg="#dcf3e3" tintColor="#15803d"
          Icon={CheckCircle2}
          loading={isLoading}
          foot={`Dari ${sm?.windowDays ?? 7} hari terakhir`}
          onClick={() => navigate('/admin/permintaan?status=SELESAI')}
        />
      </div>

      {/* ── Two-column content ── */}
      <div className="gatk-two-col">

        {/* Left: Pergerakan Stok */}
        <Card>
          <CardHead
            title="Pergerakan Stok"
            sub={`Inflow vs Outflow — ${chartDays} hari terakhir`}
            right={
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{
                  display: 'inline-flex', alignItems: 'center', height: '23px', padding: '0 9px',
                  borderRadius: '999px', fontSize: '11.5px', fontWeight: 600,
                  background: '#fce4df', color: '#c0341b', border: '1px solid #f4c2b8',
                  fontFamily: "'JetBrains Mono', monospace",
                }}>
                  -{totalUnitsOut} unit
                </span>
                <div style={{ display: 'flex', background: '#f7f9fb', borderRadius: '8px', padding: '3px' }}>
                  {[7, 14, 30].map(d => (
                    <button
                      key={d}
                      onClick={() => setChartDays(d)}
                      style={{
                        padding: '3px 10px', borderRadius: '6px', border: 0,
                        fontFamily: 'inherit', fontSize: '12px', fontWeight: 600,
                        cursor: 'pointer', transition: 'all .14s',
                        background: chartDays === d ? '#fff' : 'transparent',
                        color: chartDays === d ? '#0e1726' : '#98a2b3',
                        boxShadow: chartDays === d ? '0 1px 3px rgba(14,23,38,.1)' : 'none',
                      }}
                    >
                      {d}H
                    </button>
                  ))}
                </div>
              </div>
            }
          />
          <div style={{ padding: '20px 22px 6px' }}>
            {isLoading
              ? <div style={{ height: '80px', background: '#f7f9fb', borderRadius: '8px' }} />
              : <GroupedBarChart restockData={weeklyFlowRestock} outflowData={weeklyFlowOutflow} penyesuaianData={weeklyFlowPenyesuaian} days={chartDays} />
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

        {/* Right: single tabbed action card */}
        <Card>
          <CardHead
            title="Butuh Perhatian"
            sub={
              actionTab === 'approval' ? `${perm?.pendingCount ?? 0} permintaan menunggu persetujuan`
              : actionTab === 'stok'   ? 'Barang mendekati / di bawah stok minimum'
              :                         `${pendingUsersCount} akun belum diverifikasi`
            }
            right={
              <div style={{ display: 'flex', gap: '0', background: '#f7f9fb', borderRadius: '10px', padding: '4px' }}>
                <button
                  onClick={() => setActionTab('approval')}
                  style={{
                    padding: '5px 13px', borderRadius: '7px', border: 0,
                    fontFamily: 'inherit', fontSize: '12.5px', fontWeight: 600,
                    cursor: 'pointer', transition: 'all .15s',
                    background: actionTab === 'approval' ? '#fff' : 'transparent',
                    color: actionTab === 'approval' ? '#0e1726' : '#6b7689',
                    boxShadow: actionTab === 'approval' ? '0 1px 3px rgba(14,23,38,.1)' : 'none',
                  }}
                >
                  Approval
                  {(perm?.pendingCount ?? 0) > 0 && (
                    <span style={{
                      marginLeft: '5px', background: '#c0341b', color: '#fff',
                      borderRadius: '999px', fontSize: '10px', fontWeight: 700,
                      padding: '1px 6px', verticalAlign: 'middle',
                    }}>
                      {perm.pendingCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActionTab('stok')}
                  style={{
                    padding: '5px 13px', borderRadius: '7px', border: 0,
                    fontFamily: 'inherit', fontSize: '12.5px', fontWeight: 600,
                    cursor: 'pointer', transition: 'all .15s',
                    background: actionTab === 'stok' ? '#fff' : 'transparent',
                    color: actionTab === 'stok' ? '#0e1726' : '#6b7689',
                    boxShadow: actionTab === 'stok' ? '0 1px 3px rgba(14,23,38,.1)' : 'none',
                  }}
                >
                  Stok Kritis
                  {(inv?.lowStockCount ?? 0) > 0 && (
                    <span style={{
                      marginLeft: '5px', background: '#b45309', color: '#fff',
                      borderRadius: '999px', fontSize: '10px', fontWeight: 700,
                      padding: '1px 6px', verticalAlign: 'middle',
                    }}>
                      {inv.lowStockCount}
                    </span>
                  )}
                </button>
                <button
                  onClick={() => setActionTab('user')}
                  style={{
                    padding: '5px 13px', borderRadius: '7px', border: 0,
                    fontFamily: 'inherit', fontSize: '12.5px', fontWeight: 600,
                    cursor: 'pointer', transition: 'all .15s',
                    background: actionTab === 'user' ? '#fff' : 'transparent',
                    color: actionTab === 'user' ? '#0e1726' : '#6b7689',
                    boxShadow: actionTab === 'user' ? '0 1px 3px rgba(14,23,38,.1)' : 'none',
                  }}
                >
                  User Baru
                  {pendingUsersCount > 0 && (
                    <span style={{
                      marginLeft: '5px', background: '#15803d', color: '#fff',
                      borderRadius: '999px', fontSize: '10px', fontWeight: 700,
                      padding: '1px 6px', verticalAlign: 'middle',
                    }}>
                      {pendingUsersCount}
                    </span>
                  )}
                </button>
              </div>
            }
          />

          {/* Tab: Approval */}
          {actionTab === 'approval' && (
            <div style={{ padding: '6px 22px 14px' }}>
              {loadingPending
                ? <LoadingSkeleton variant="list" />
                : pendingItems.length === 0
                  ? (
                    <div style={{ textAlign: 'center', padding: '32px 0', color: '#98a2b3', fontSize: '13px' }}>
                      Tidak ada permintaan yang menunggu
                    </div>
                  )
                  : (
                    <>
                      {pendingItems.map(r => (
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
                      ))}
                      <button
                        onClick={() => navigate('/admin/permintaan?status=MENUNGGU_ADMIN')}
                        style={{
                          marginTop: '12px', width: '100%', padding: '8px', borderRadius: '9px',
                          border: '1px dashed #dfe4ec', background: 'transparent', cursor: 'pointer',
                          fontSize: '12.5px', fontWeight: 500, color: '#6b7689', fontFamily: 'inherit',
                          transition: 'background .14s, color .14s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#f7f9fb'; e.currentTarget.style.color = '#0e1726' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b7689' }}
                      >
                        Lihat semua permintaan →
                      </button>
                    </>
                  )
              }
            </div>
          )}

          {/* Tab: Stok Kritis */}
          {/* Tab: User Baru */}
          {actionTab === 'user' && (
            <div style={{ padding: '6px 22px 14px' }}>
              {loadingUsers
                ? <LoadingSkeleton variant="list" />
                : pendingUsers.length === 0
                  ? (
                    <div style={{ textAlign: 'center', padding: '32px 0', color: '#98a2b3', fontSize: '13px' }}>
                      <UserPlus size={28} style={{ color: '#d1d5db', display: 'block', margin: '0 auto 10px' }} />
                      Tidak ada akun baru yang menunggu verifikasi
                    </div>
                  )
                  : (
                    <>
                      {pendingUsers.map(u => (
                        <div key={u.id} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 0', borderBottom: '1px solid #eef1f5' }}>
                          <span style={{
                            width: '36px', height: '36px', borderRadius: '9px', flexShrink: 0,
                            background: '#dcf3e3', color: '#15803d',
                            display: 'grid', placeItems: 'center',
                          }}>
                            <UserPlus size={17} />
                          </span>
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <b style={{ fontWeight: 600, fontSize: '13.5px', color: '#0e1726', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {u.nama}
                            </b>
                            <span style={{ fontSize: '12px', color: '#6b7689' }}>
                              {u.divisi ?? '—'}
                              <span style={{
                                marginLeft: '8px', padding: '1px 7px', borderRadius: '999px',
                                background: '#eef1f6', color: '#3c4658',
                                fontSize: '11px', fontWeight: 600,
                              }}>
                                {u.role}
                              </span>
                            </span>
                          </div>
                          <div style={{ display: 'flex', gap: '6px', flexShrink: 0 }}>
                            <button
                              onClick={() => handleVerify(u.id)}
                              disabled={verifyUser.isPending}
                              style={{
                                height: '30px', padding: '0 11px', borderRadius: '7px',
                                border: 'none', background: '#16a34a', color: '#fff',
                                fontSize: '12px', fontWeight: 600, cursor: verifyUser.isPending ? 'not-allowed' : 'pointer',
                                fontFamily: 'inherit', transition: 'background .14s',
                                opacity: verifyUser.isPending ? 0.6 : 1,
                              }}
                              onMouseEnter={e => { if (!verifyUser.isPending) e.currentTarget.style.background = '#15803d' }}
                              onMouseLeave={e => e.currentTarget.style.background = '#16a34a'}
                            >
                              Verifikasi
                            </button>
                            <button
                              onClick={() => handleReject(u.id)}
                              disabled={rejectUser.isPending}
                              style={{
                                height: '30px', padding: '0 11px', borderRadius: '7px',
                                border: '1px solid #e4e8ee', background: '#fff', color: '#6b7689',
                                fontSize: '12px', fontWeight: 600, cursor: rejectUser.isPending ? 'not-allowed' : 'pointer',
                                fontFamily: 'inherit', transition: 'all .14s',
                                opacity: rejectUser.isPending ? 0.6 : 1,
                              }}
                              onMouseEnter={e => { if (!rejectUser.isPending) { e.currentTarget.style.background = '#fce4df'; e.currentTarget.style.color = '#c0341b'; e.currentTarget.style.borderColor = '#f4c2b8' } }}
                              onMouseLeave={e => { e.currentTarget.style.background = '#fff'; e.currentTarget.style.color = '#6b7689'; e.currentTarget.style.borderColor = '#e4e8ee' }}
                            >
                              Tolak
                            </button>
                          </div>
                        </div>
                      ))}
                      <button
                        onClick={() => navigate('/admin/users')}
                        style={{
                          marginTop: '12px', width: '100%', padding: '8px', borderRadius: '9px',
                          border: '1px dashed #dfe4ec', background: 'transparent', cursor: 'pointer',
                          fontSize: '12.5px', fontWeight: 500, color: '#6b7689', fontFamily: 'inherit',
                          transition: 'background .14s, color .14s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#f7f9fb'; e.currentTarget.style.color = '#0e1726' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b7689' }}
                      >
                        Kelola semua pengguna →
                      </button>
                    </>
                  )
              }
            </div>
          )}

          {actionTab === 'stok' && (
            <div style={{ padding: '6px 22px 14px' }}>
              {loadingBarang
                ? <LoadingSkeleton variant="list" />
                : lowStockItems.length === 0
                  ? (
                    <div style={{ textAlign: 'center', padding: '32px 0', color: '#98a2b3', fontSize: '13px' }}>
                      Semua stok dalam kondisi aman
                    </div>
                  )
                  : (
                    <>
                      {lowStockItems.map(it => {
                        const ratio   = Math.min(100, Math.round((it.stok / ((it.stokMinimum || 1) * 3)) * 100))
                        const pColor  = progressColor(it.stok, it.stokMinimum)
                        const deficit = Math.max(0, it.stokMinimum - it.stok)
                        return (
                          <div key={it.id} style={{ padding: '11px 0', borderBottom: '1px solid #eef1f5' }}>
                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px', marginBottom: '7px' }}>
                              <div style={{ flex: 1, minWidth: 0 }}>
                                <b style={{ fontWeight: 600, fontSize: '13px', color: '#0e1726', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                  {it.namaBarang}
                                </b>
                                <span style={{ fontSize: '11.5px', color: '#6b7689', fontFamily: "'JetBrains Mono', monospace" }}>
                                  {it.kodeBarang}
                                  {deficit > 0 && (
                                    <span style={{ color: '#c0341b', fontWeight: 600, marginLeft: '6px' }}>
                                      butuh +{deficit} {it.satuan}
                                    </span>
                                  )}
                                </span>
                              </div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: '12.5px', whiteSpace: 'nowrap' }}>
                                  <b style={{ color: pColor }}>{it.stok}</b>
                                  <span style={{ color: '#98a2b3' }}> / {it.stokMinimum}</span>
                                </span>
                                <button
                                  onClick={() => navigate('/admin/stok/masuk')}
                                  style={{
                                    height: '28px', padding: '0 10px', borderRadius: '7px',
                                    border: '1px solid #dfe4ec', background: '#f7f9fb',
                                    fontSize: '11.5px', fontWeight: 600, color: '#3c4658',
                                    cursor: 'pointer', fontFamily: 'inherit', transition: 'all .14s',
                                    whiteSpace: 'nowrap',
                                  }}
                                  onMouseEnter={e => { e.currentTarget.style.background = '#0e1726'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = '#0e1726' }}
                                  onMouseLeave={e => { e.currentTarget.style.background = '#f7f9fb'; e.currentTarget.style.color = '#3c4658'; e.currentTarget.style.borderColor = '#dfe4ec' }}
                                >
                                  Restock
                                </button>
                              </div>
                            </div>
                            <div style={{ height: '6px', borderRadius: '999px', background: '#e4e8ee', overflow: 'hidden' }}>
                              <div style={{ height: '100%', width: `${ratio}%`, borderRadius: '999px', background: pColor, transition: 'width .3s' }} />
                            </div>
                          </div>
                        )
                      })}
                      <button
                        onClick={() => navigate('/admin/laporan/stok?sort=low')}
                        style={{
                          marginTop: '12px', width: '100%', padding: '8px', borderRadius: '9px',
                          border: '1px dashed #dfe4ec', background: 'transparent', cursor: 'pointer',
                          fontSize: '12.5px', fontWeight: 500, color: '#6b7689', fontFamily: 'inherit',
                          transition: 'background .14s, color .14s',
                        }}
                        onMouseEnter={e => { e.currentTarget.style.background = '#f7f9fb'; e.currentTarget.style.color = '#0e1726' }}
                        onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b7689' }}
                      >
                        Lihat semua laporan stok →
                      </button>
                    </>
                  )
              }
            </div>
          )}
        </Card>
      </div>

      {/* ── Analisis: Top Barang / Top Staf tabs ── */}
      <Card style={{ marginTop: '16px' }}>
        <CardHead
          title="Analisis Periode (30 Hari Terakhir)"
          sub="Evaluasi barang paling banyak diminta & staf paling aktif"
          right={
            <div style={{ display: 'flex', gap: '6px', background: '#f7f9fb', borderRadius: '10px', padding: '4px' }}>
              {[
                { key: 'barang', label: 'Top Barang' },
                { key: 'staf',   label: 'Top Staf' },
              ].map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  style={{
                    padding: '6px 16px', borderRadius: '7px', border: 0,
                    fontFamily: 'inherit', fontSize: '13px', fontWeight: 600,
                    cursor: 'pointer', transition: 'all .15s',
                    background: activeTab === tab.key ? '#fff' : 'transparent',
                    color: activeTab === tab.key ? '#0e1726' : '#6b7689',
                    boxShadow: activeTab === tab.key ? '0 1px 3px rgba(14,23,38,.1)' : 'none',
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        />
        <div style={{ padding: '0 22px 14px' }}>
          {activeTab === 'barang' ? (
            isLoading
              ? <LoadingSkeleton variant="list" />
              : topBarang.length === 0
                ? (
                  <div style={{ textAlign: 'center', padding: '28px 0', color: '#98a2b3', fontSize: '13px' }}>
                    Belum ada data permintaan bulan ini
                  </div>
                )
                : topBarang.map((item, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '13px 0', borderBottom: '1px solid #eef1f5' }}>
                    <span style={{
                      width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0,
                      background: i === 0 ? '#fef9c3' : i === 1 ? '#eef1f6' : i === 2 ? '#fce4df' : '#f7f9fb',
                      color: i === 0 ? '#854d0e' : i === 1 ? '#475569' : i === 2 ? '#9f1239' : '#6b7689',
                      fontWeight: 800, fontSize: '12.5px',
                      display: 'grid', placeItems: 'center',
                    }}>
                      {i + 1}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ fontSize: '13.5px', color: '#0e1726', display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {item.namaBarang}
                      </b>
                      <span style={{ fontSize: '12px', color: '#6b7689', fontFamily: "'JetBrains Mono', monospace" }}>
                        {item.kodeBarang}
                      </span>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: '14px', color: '#c0341b' }}>
                        {item.totalKeluar}
                      </div>
                      <div style={{ fontSize: '11px', color: '#98a2b3' }}>{item.satuan} keluar</div>
                    </div>
                  </div>
                ))
          ) : (
            isLoading
              ? <LoadingSkeleton variant="list" />
              : topStaf.length === 0
                ? (
                  <div style={{ textAlign: 'center', padding: '28px 0', color: '#98a2b3', fontSize: '13px' }}>
                    Belum ada data permintaan bulan ini
                  </div>
                )
                : topStaf.map((staf, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '14px', padding: '13px 0', borderBottom: '1px solid #eef1f5' }}>
                    <span style={{
                      width: '28px', height: '28px', borderRadius: '50%', flexShrink: 0,
                      background: i === 0 ? '#fef9c3' : i === 1 ? '#eef1f6' : '#fce4df',
                      color: i === 0 ? '#854d0e' : i === 1 ? '#475569' : '#9f1239',
                      fontWeight: 800, fontSize: '12.5px',
                      display: 'grid', placeItems: 'center',
                    }}>
                      {i + 1}
                    </span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <b style={{ fontSize: '13.5px', color: '#0e1726', display: 'block' }}>{staf.nama}</b>
                      <span style={{ fontSize: '12px', color: '#6b7689' }}>{staf.divisi ?? '—'}</span>
                    </div>
                    <div style={{ textAlign: 'right', flexShrink: 0 }}>
                      <div style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700, fontSize: '14px', color: '#0e1726' }}>
                        {staf.totalPermintaan}
                      </div>
                      <div style={{ fontSize: '11px', color: '#98a2b3' }}>permintaan</div>
                    </div>
                  </div>
                ))
          )}
        </div>
      </Card>

      <PermintaanDetailDialog
        id={selectedPermintaanId}
        open={!!selectedPermintaanId}
        onOpenChange={open => !open && setSelectedPermintaanId(null)}
      />
    </>
  )
}
