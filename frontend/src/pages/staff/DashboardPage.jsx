import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ClipboardList, Clock, CheckCircle2, PackageCheck, Package, ChevronRight, X } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { useStaffDashboard } from '@/hooks/useDashboard'
import { usePermintaanById, useCancelPermintaan } from '@/hooks/usePermintaan'
import toast from 'react-hot-toast'

// ── KPI Card ─────────────────────────────────────────────────
function KpiCard({ Icon, label, value, subtitle, tintBg, tintColor, loading }) {
  return (
    <div style={{
      background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
      padding: '18px 18px 16px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <span style={{
          fontSize: '11px', fontWeight: 700, letterSpacing: '.1em',
          textTransform: 'uppercase', color: '#6b7689',
        }}>
          {label}
        </span>
        <span style={{
          width: '34px', height: '34px', borderRadius: '9px', flexShrink: 0,
          display: 'grid', placeItems: 'center',
          background: tintBg, color: tintColor,
        }}>
          <Icon size={18} />
        </span>
      </div>
      {loading
        ? <div style={{ height: '32px', width: '80px', background: '#f7f9fb', borderRadius: '8px', marginTop: '12px' }} />
        : <div style={{
            fontSize: '30px', fontWeight: 800, letterSpacing: '-.02em', marginTop: '12px',
            lineHeight: 1, fontFamily: "'JetBrains Mono', monospace", color: '#0e1726',
          }}>
            {value ?? 0}
          </div>
      }
      <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#98a2b3' }}>{subtitle}</p>
    </div>
  )
}

// ── Detail Modal ──────────────────────────────────────────────
function PermintaanDetailModal({ id, onClose }) {
  const { data, isLoading, isError } = usePermintaanById(id)
  const cancelMutation = useCancelPermintaan()

  const handleCancel = () => cancelMutation.mutate({ id }, {
    onSuccess: () => { toast.success('Permintaan berhasil dibatalkan.'); onClose() },
    onError:   () => toast.error('Gagal membatalkan permintaan.'),
  })

  function formatDateTime(iso) {
    const d = new Date(iso)
    return (
      d.toLocaleDateString('id-ID') + ', ' +
      d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')
    )
  }

  return (
    // Overlay
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(14,23,38,.45)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px',
      }}
    >
      {/* Card */}
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '520px',
          boxShadow: '0 20px 60px rgba(14,23,38,.18)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '22px 24px 18px',
          borderBottom: '1px solid #eef1f5',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        }}>
          <div>
            <h2 style={{
              margin: 0, fontSize: '18px', fontWeight: 800, color: '#0e1726',
              letterSpacing: '-.01em', fontFamily: "'JetBrains Mono', monospace",
            }}>
              {data?.kodePermintaan ?? '—'}
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: '13px', color: '#6b7689' }}>
              Detail permintaan Anda
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              width: '30px', height: '30px', borderRadius: '8px', border: '1px solid #e4e8ee',
              background: '#f7f9fb', cursor: 'pointer', display: 'grid', placeItems: 'center',
              color: '#6b7689', transition: 'background .12s, color .12s', flexShrink: 0,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#eef1f5'; e.currentTarget.style.color = '#0e1726' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#f7f9fb'; e.currentTarget.style.color = '#6b7689' }}
          >
            <X size={15} />
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '20px 24px 24px' }}>
          {isLoading ? (
            <LoadingSkeleton variant="list" rows={4} />
          ) : isError ? (
            <p style={{ margin: 0, color: '#c0341b', fontSize: '13.5px' }}>
              Gagal memuat detail permintaan.
            </p>
          ) : (
            <>
              {/* Meta row */}
              <div style={{
                display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px',
                marginBottom: '20px',
              }}>
                <div>
                  <p style={{ margin: '0 0 4px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#98a2b3' }}>
                    Tanggal Diajukan
                  </p>
                  <p style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#0e1726' }}>
                    {formatDateTime(data?.createdAt)}
                  </p>
                </div>
                <div>
                  <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#98a2b3' }}>
                    Status
                  </p>
                  <StatusBadge type="admin" value={data?.statusAdmin} />
                </div>
              </div>

              {/* Items table */}
              <div style={{
                border: '1px solid #e4e8ee', borderRadius: '10px', overflow: 'hidden',
              }}>
                {/* Table head */}
                <div style={{
                  display: 'grid', gridTemplateColumns: '110px 1fr 64px 64px',
                  background: '#f7f9fb', padding: '9px 14px',
                  borderBottom: '1px solid #e4e8ee',
                }}>
                  {['KODE', 'BARANG', 'JUMLAH', 'SATUAN'].map(col => (
                    <span key={col} style={{
                      fontSize: '11px', fontWeight: 700, letterSpacing: '.08em',
                      textTransform: 'uppercase', color: '#6b7689',
                    }}>
                      {col}
                    </span>
                  ))}
                </div>

                {/* Rows */}
                {(data?.items ?? []).map((item, i, arr) => (
                  <div
                    key={item.id}
                    style={{
                      display: 'grid', gridTemplateColumns: '110px 1fr 64px 64px',
                      padding: '11px 14px', alignItems: 'center',
                      borderBottom: i < arr.length - 1 ? '1px solid #eef1f5' : 'none',
                    }}
                  >
                    <span style={{
                      display: 'inline-flex', alignItems: 'center',
                      padding: '3px 8px', borderRadius: '6px',
                      background: '#e7eefe', color: '#2563eb',
                      fontSize: '12px', fontWeight: 700, letterSpacing: '.02em',
                      fontFamily: "'JetBrains Mono', monospace",
                      width: 'fit-content',
                    }}>
                      {item.barang?.kodeBarang ?? '—'}
                    </span>
                    <span style={{ fontSize: '13.5px', fontWeight: 500, color: '#0e1726', paddingLeft: '4px' }}>
                      {item.barang?.namaBarang ?? '—'}
                    </span>
                    <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#0e1726', fontFamily: "'JetBrains Mono', monospace" }}>
                      {item.jumlahDiminta}
                    </span>
                    <span style={{ fontSize: '13px', color: '#6b7689' }}>
                      {item.barang?.satuan ?? '—'}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '0 24px 22px',
          display: 'flex', justifyContent: 'flex-end', gap: '10px',
        }}>
          {data?.statusAdmin === 'MENUNGGU_ADMIN' && (
            <button
              onClick={handleCancel}
              disabled={cancelMutation.isPending}
              style={{
                padding: '10px 22px', borderRadius: '10px',
                border: '1px solid #f4c2b8',
                background: cancelMutation.isPending ? '#fce4df' : '#fff',
                color: '#c0341b', cursor: cancelMutation.isPending ? 'not-allowed' : 'pointer',
                fontSize: '14px', fontWeight: 600, fontFamily: 'inherit',
                transition: 'background .14s',
                opacity: cancelMutation.isPending ? .7 : 1,
              }}
              onMouseEnter={e => { if (!cancelMutation.isPending) e.currentTarget.style.background = '#fce4df' }}
              onMouseLeave={e => { if (!cancelMutation.isPending) e.currentTarget.style.background = '#fff' }}
            >
              {cancelMutation.isPending ? 'Membatalkan...' : 'Batalkan'}
            </button>
          )}
          <button
            onClick={onClose}
            style={{
              padding: '10px 28px', borderRadius: '10px', border: 0,
              background: '#0e1726', color: '#fff', cursor: 'pointer',
              fontSize: '14px', fontWeight: 700, fontFamily: 'inherit',
              transition: 'background .14s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#1e2d40'}
            onMouseLeave={e => e.currentTarget.style.background = '#0e1726'}
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  )
}

// ── Page ─────────────────────────────────────────────────────
export default function DashboardPage() {
  const navigate = useNavigate()
  const { data, isLoading, isError } = useStaffDashboard()
  const [selectedId, setSelectedId] = useState(null)

  const summary = data?.summary
  const recent  = data?.recentPermintaan ?? []

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Ringkasan aktivitas permintaan ATK Anda" />

      {isError && (
        <div style={{
          marginBottom: '16px', padding: '12px 16px', borderRadius: '10px',
          background: '#fce4df', border: '1px solid #f4c2b8', color: '#c0341b', fontSize: '13.5px',
        }}>
          Gagal memuat data dashboard. Coba muat ulang halaman.
        </div>
      )}

      {/* KPI grid */}
      <div className="gatk-kpi-grid">
        <KpiCard
          Icon={ClipboardList} label="Total Permintaan"
          value={summary?.total} loading={isLoading}
          subtitle="Sepanjang waktu"
          tintBg="#e7eefe" tintColor="#2563eb"
        />
        <KpiCard
          Icon={Clock} label="Menunggu Review"
          value={summary?.MENUNGGU_ADMIN} loading={isLoading}
          subtitle="Sedang diproses admin"
          tintBg="#fcefcf" tintColor="#b45309"
        />
        <KpiCard
          Icon={CheckCircle2} label="Disetujui"
          value={summary?.DISETUJUI_ADMIN} loading={isLoading}
          subtitle="Siap diambil / dikirim"
          tintBg="#dcf3e3" tintColor="#15803d"
        />
        <KpiCard
          Icon={PackageCheck} label="Selesai"
          value={summary?.SELESAI} loading={isLoading}
          subtitle="Permintaan tuntas"
          tintBg="#eef1f6" tintColor="#3c4658"
        />
      </div>

      {/* Recent permintaan card */}
      <div style={{
        background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
        boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
      }}>
        <div style={{
          padding: '18px 22px', borderBottom: '1px solid #eef1f5',
          display: 'flex', alignItems: 'flex-start', gap: '14px',
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, letterSpacing: '-.01em', color: '#0e1726' }}>
              Permintaan Terbaru
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b7689' }}>
              {isLoading ? '...' : `${recent.length} permintaan terakhir`}
            </p>
          </div>
          <button
            onClick={() => navigate('/staff/permintaan')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '2px',
              padding: '6px 10px', borderRadius: '9px', border: 0,
              background: 'transparent', cursor: 'pointer',
              fontSize: '13px', fontWeight: 500, color: '#6b7689',
              transition: 'background .14s, color .14s', fontFamily: 'inherit',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f7f9fb'; e.currentTarget.style.color = '#0e1726' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b7689' }}
          >
            Lihat semua <ChevronRight size={14} />
          </button>
        </div>

        {isLoading ? (
          <div style={{ padding: '20px 22px' }}>
            <LoadingSkeleton variant="list" rows={3} />
          </div>
        ) : recent.length === 0 ? (
          <div style={{ padding: '40px 22px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: '13.5px', color: '#98a2b3' }}>
              Belum ada permintaan.{' '}
              <button
                onClick={() => navigate('/staff/barang')}
                style={{
                  background: 'none', border: 0, color: '#2563eb',
                  fontWeight: 600, cursor: 'pointer', fontSize: '13.5px', fontFamily: 'inherit',
                }}
              >
                Buat sekarang
              </button>
            </p>
          </div>
        ) : (
          <div>
            {recent.map((row, i) => (
              <button
                key={row.id}
                type="button"
                onClick={() => setSelectedId(row.id)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  width: '100%', padding: '14px 22px',
                  borderBottom: i < recent.length - 1 ? '1px solid #eef1f5' : 'none',
                  background: 'transparent', border: 0, cursor: 'pointer',
                  transition: 'background .12s', textAlign: 'left', fontFamily: 'inherit',
                }}
                onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
                onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
              >
                <div>
                  <p style={{
                    margin: 0, fontWeight: 600, fontSize: '13.5px', color: '#0e1726',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}>
                    {row.kodePermintaan}
                  </p>
                  <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#6b7689' }}>
                    {new Date(row.createdAt).toLocaleDateString('id-ID')}
                    {' · '}
                    {row.jumlahItem} item
                    {' · '}
                    {row.totalUnit} unit
                  </p>
                </div>
                <StatusBadge type="admin" value={row.statusAdmin} />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* CTA Banner */}
      <div style={{
        background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
        padding: '18px 22px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
        display: 'flex', alignItems: 'center', gap: '16px',
        marginTop: '8px',
      }}>
        <div style={{
          width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
          background: '#e7eefe', color: '#2563eb',
          display: 'grid', placeItems: 'center',
        }}>
          <Package size={20} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: '14px', color: '#0e1726' }}>
            Butuh ATK baru?
          </p>
          <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#6b7689' }}>
            Telusuri katalog dan ajukan permintaan dalam hitungan detik.
          </p>
        </div>
        <button
          onClick={() => navigate('/staff/barang')}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '9px 16px', borderRadius: '9px', border: 0,
            background: '#2563eb', color: '#fff', cursor: 'pointer',
            fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap', fontFamily: 'inherit',
            transition: 'background .14s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#1d4ed8'}
          onMouseLeave={e => e.currentTarget.style.background = '#2563eb'}
        >
          <Package size={15} />
          Telusuri Katalog
        </button>
      </div>

      {/* Detail Modal */}
      {selectedId && (
        <PermintaanDetailModal
          id={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </>
  )
}
