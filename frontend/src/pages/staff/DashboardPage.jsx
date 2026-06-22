import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Clock, CheckCircle2, Truck, PackageCheck, Package, ChevronRight, X, XCircle, UserCheck } from 'lucide-react'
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
      background: '#fff', border: '1px solid #e8ddd0', borderRadius: '13px',
      padding: '18px 18px 16px', boxShadow: '0 1px 2px rgba(42,26,10,.05), 0 1px 3px rgba(42,26,10,.04)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px' }}>
        <span style={{
          fontSize: '11px', fontWeight: 700, letterSpacing: '.1em',
          textTransform: 'uppercase', color: '#6b5040',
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
        ? <div style={{ height: '32px', width: '80px', background: '#f5efe7', borderRadius: '8px', marginTop: '12px' }} />
        : <div style={{
            fontSize: '30px', fontWeight: 800, letterSpacing: '-.02em', marginTop: '12px',
            lineHeight: 1, fontFamily: "'JetBrains Mono', monospace", color: '#2a1a0a',
          }}>
            {value ?? 0}
          </div>
      }
      <p style={{ margin: '8px 0 0', fontSize: '12px', color: '#9e8070' }}>{subtitle}</p>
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
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(42,26,10,.45)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '520px',
          boxShadow: '0 20px 60px rgba(42,26,10,.20)',
          overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '22px 24px 18px',
          borderBottom: '1px solid #ede6dc',
          display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between',
        }}>
          <div>
            <h2 style={{
              margin: 0, fontSize: '18px', fontWeight: 800, color: '#2a1a0a',
              letterSpacing: '-.01em', fontFamily: "'JetBrains Mono', monospace",
            }}>
              {data?.kodePermintaan ?? '—'}
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: '13px', color: '#6b5040' }}>
              Detail permintaan Anda
            </p>
          </div>
          <button
            onClick={onClose}
            style={{
              width: '30px', height: '30px', borderRadius: '8px', border: '1px solid #e8ddd0',
              background: '#f5efe7', cursor: 'pointer', display: 'grid', placeItems: 'center',
              color: '#6b5040', transition: 'background .12s, color .12s', flexShrink: 0,
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#ede6dc'; e.currentTarget.style.color = '#2a1a0a' }}
            onMouseLeave={e => { e.currentTarget.style.background = '#f5efe7'; e.currentTarget.style.color = '#6b5040' }}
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
                  <p style={{ margin: '0 0 4px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#9e8070' }}>
                    Tanggal Diajukan
                  </p>
                  <p style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#2a1a0a' }}>
                    {formatDateTime(data?.createdAt)}
                  </p>
                </div>
                <div>
                  <p style={{ margin: '0 0 6px', fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.08em', color: '#9e8070' }}>
                    Status
                  </p>
                  {data?.tugas && ['DIAMBIL', 'SEDANG_DIANTAR'].includes(data.tugas.statusTugas)
                    ? <StatusBadge type="tugas" value={data.tugas.statusTugas} />
                    : <StatusBadge type="admin" value={data?.statusAdmin} />
                  }
                </div>
              </div>

              {/* Items table */}
              <div style={{
                border: '1px solid #e8ddd0', borderRadius: '10px', overflow: 'hidden',
              }}>
                {/* Table head */}
                <div style={{
                  display: 'grid', gridTemplateColumns: '110px 1fr 64px 64px',
                  background: '#f5efe7', padding: '9px 14px',
                  borderBottom: '1px solid #e8ddd0',
                }}>
                  {['KODE', 'BARANG', 'JUMLAH', 'SATUAN'].map(col => (
                    <span key={col} style={{
                      fontSize: '11px', fontWeight: 700, letterSpacing: '.08em',
                      textTransform: 'uppercase', color: '#6b5040',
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
                      borderBottom: i < arr.length - 1 ? '1px solid #ede6dc' : 'none',
                    }}
                  >
                    <span style={{
                      display: 'inline-flex', alignItems: 'center',
                      padding: '3px 8px', borderRadius: '6px',
                      background: '#fef3c7', color: '#92400e',
                      fontSize: '12px', fontWeight: 700, letterSpacing: '.02em',
                      fontFamily: "'JetBrains Mono', monospace",
                      width: 'fit-content',
                    }}>
                      {item.barang?.kodeBarang ?? '—'}
                    </span>
                    <span style={{ fontSize: '13.5px', fontWeight: 500, color: '#2a1a0a', paddingLeft: '4px' }}>
                      {item.barang?.namaBarang ?? '—'}
                    </span>
                    <span style={{ fontSize: '13.5px', fontWeight: 700, color: '#2a1a0a', fontFamily: "'JetBrains Mono', monospace" }}>
                      {item.jumlahDiminta}
                    </span>
                    <span style={{ fontSize: '13px', color: '#6b5040' }}>
                      {item.barang?.satuan ?? '—'}
                    </span>
                  </div>
                ))}
              </div>

              {/* Catatan admin */}
              {data?.catatanAdmin && (
                <div style={{
                  marginTop: '14px',
                  borderRadius: '10px',
                  padding: '13px 16px',
                  background: data?.statusAdmin === 'DITOLAK_ADMIN' ? '#fce4df' : '#fef3c7',
                  border: data?.statusAdmin === 'DITOLAK_ADMIN' ? '1px solid #f4c2b8' : '1px solid #fde68a',
                }}>
                  <p style={{
                    margin: '0 0 5px', fontSize: '11px', fontWeight: 700,
                    textTransform: 'uppercase', letterSpacing: '.08em',
                    color: data?.statusAdmin === 'DITOLAK_ADMIN' ? '#a02a13' : '#92400e',
                  }}>
                    {data?.statusAdmin === 'DITOLAK_ADMIN' ? 'Alasan Penolakan' : 'Catatan Admin'}
                  </p>
                  <p style={{
                    margin: 0, fontSize: '13.5px', lineHeight: 1.55, fontWeight: 500,
                    color: data?.statusAdmin === 'DITOLAK_ADMIN' ? '#c0341b' : '#b45309',
                  }}>
                    {data.catatanAdmin}
                  </p>
                </div>
              )}

              {/* Info Pengiriman — muncul setelah DISETUJUI_ADMIN (tugas ada) */}
              {data?.tugas && (() => {
                const tugas = data.tugas
                const hasPetugas = tugas.petugasId !== null
                const isSedangDiantar = tugas.statusTugas === 'SEDANG_DIANTAR'
                const isDiambil = tugas.statusTugas === 'DIAMBIL'
                const IconComp = isSedangDiantar ? Truck : isDiambil ? UserCheck : Clock
                const iconColor = isSedangDiantar ? '#d97706' : isDiambil ? '#0369a1' : '#9e8070'
                return (
                  <div style={{
                    marginTop: '14px', borderRadius: '10px', padding: '13px 16px',
                    background: hasPetugas ? '#f0f8ff' : '#f5efe7',
                    border: hasPetugas ? '1px solid #bae0fd' : '1px solid #e8ddd0',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '7px', marginBottom: '10px' }}>
                      <IconComp size={14} style={{ color: iconColor, flexShrink: 0 }} />
                      <span style={{
                        fontSize: '11px', fontWeight: 700, textTransform: 'uppercase',
                        letterSpacing: '.08em', color: '#6b5040',
                      }}>
                        Info Pengiriman
                      </span>
                      <StatusBadge type="tugas" value={tugas.statusTugas} />
                    </div>
                    {hasPetugas ? (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
                        <div>
                          <p style={{ margin: '0 0 2px', fontSize: '11px', color: '#9e8070', fontWeight: 500 }}>
                            {isSedangDiantar ? 'Sedang Diantar Oleh' : 'Diambil Oleh'}
                          </p>
                          <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#2a1a0a' }}>
                            {tugas.petugasNama ?? '—'}
                          </p>
                        </div>
                        {tugas.lokasiTujuan && (
                          <div>
                            <p style={{ margin: '0 0 2px', fontSize: '11px', color: '#9e8070', fontWeight: 500 }}>
                              Tujuan
                            </p>
                            <p style={{ margin: 0, fontSize: '14px', fontWeight: 600, color: '#2a1a0a' }}>
                              {tugas.lokasiTujuan}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontSize: '13.5px', color: '#9e8070' }}>
                        Menunggu petugas mengambil tugas pengiriman.
                      </p>
                    )}
                  </div>
                )
              })()}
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
              background: '#2a1a0a', color: '#fff', cursor: 'pointer',
              fontSize: '14px', fontWeight: 700, fontFamily: 'inherit',
              transition: 'background .14s',
            }}
            onMouseEnter={e => e.currentTarget.style.background = '#3d2810'}
            onMouseLeave={e => e.currentTarget.style.background = '#2a1a0a'}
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
      <div className="gatk-kpi-grid-5">
        <KpiCard
          Icon={Clock} label="Menunggu"
          value={summary?.MENUNGGU_ADMIN} loading={isLoading}
          subtitle="Menunggu review admin"
          tintBg="#fef3c7" tintColor="#b45309"
        />
        <KpiCard
          Icon={CheckCircle2} label="Disetujui"
          value={summary?.DISETUJUI_ADMIN} loading={isLoading}
          subtitle="Disetujui, sedang diproses"
          tintBg="#dcf3e3" tintColor="#15803d"
        />
        <KpiCard
          Icon={Truck} label="Di antar"
          value={summary?.SEDANG_DIANTAR} loading={isLoading}
          subtitle="Petugas sedang mengantar"
          tintBg="#fef9c3" tintColor="#a16207"
        />
        <KpiCard
          Icon={PackageCheck} label="Selesai"
          value={summary?.SELESAI} loading={isLoading}
          subtitle="Permintaan tuntas"
          tintBg="#f0e8de" tintColor="#6b4226"
        />
        <KpiCard
          Icon={XCircle} label="Ditolak"
          value={summary?.DITOLAK_ADMIN} loading={isLoading}
          subtitle="Ditolak oleh admin"
          tintBg="#fce4df" tintColor="#c0341b"
        />
      </div>

      {/* Recent permintaan card */}
      <div style={{
        background: '#fff', border: '1px solid #e8ddd0', borderRadius: '13px',
        boxShadow: '0 1px 2px rgba(42,26,10,.05), 0 1px 3px rgba(42,26,10,.04)',
      }}>
        <div style={{
          padding: '18px 22px', borderBottom: '1px solid #ede6dc',
          display: 'flex', alignItems: 'flex-start', gap: '14px',
        }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, letterSpacing: '-.01em', color: '#2a1a0a' }}>
              Permintaan Terbaru
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b5040' }}>
              {isLoading ? '...' : `${recent.length} permintaan terakhir`}
            </p>
          </div>
          <button
            onClick={() => navigate('/staff/permintaan')}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: '2px',
              padding: '6px 10px', borderRadius: '9px', border: 0,
              background: 'transparent', cursor: 'pointer',
              fontSize: '13px', fontWeight: 500, color: '#6b5040',
              transition: 'background .14s, color .14s', fontFamily: 'inherit',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = '#f5efe7'; e.currentTarget.style.color = '#2a1a0a' }}
            onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#6b5040' }}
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
            <p style={{ margin: 0, fontSize: '13.5px', color: '#9e8070' }}>
              Belum ada permintaan.{' '}
              <button
                onClick={() => navigate('/staff/barang')}
                style={{
                  background: 'none', border: 0, color: '#d97706',
                  fontWeight: 600, cursor: 'pointer', fontSize: '13.5px', fontFamily: 'inherit',
                }}
              >
                Buat sekarang
              </button>
            </p>
          </div>
        ) : (
          <div>
            {recent.map((row, i) => {
              const isDitolak = row.statusAdmin === 'DITOLAK_ADMIN'
              return (
                <button
                  key={row.id}
                  type="button"
                  onClick={() => setSelectedId(row.id)}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    width: '100%', padding: '14px 22px',
                    borderBottom: i < recent.length - 1 ? '1px solid #ede6dc' : 'none',
                    background: isDitolak ? '#fff8f7' : 'transparent',
                    border: 0, cursor: 'pointer',
                    transition: 'background .12s', textAlign: 'left', fontFamily: 'inherit',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = isDitolak ? '#fce4df' : '#f5efe7'}
                  onMouseLeave={e => e.currentTarget.style.background = isDitolak ? '#fff8f7' : 'transparent'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                    {isDitolak && (
                      <XCircle size={15} style={{ color: '#c0341b', flexShrink: 0 }} />
                    )}
                    <div style={{ minWidth: 0 }}>
                      <p style={{
                        margin: 0, fontWeight: 600, fontSize: '13.5px',
                        color: isDitolak ? '#c0341b' : '#2a1a0a',
                        fontFamily: "'JetBrains Mono', monospace",
                      }}>
                        {row.kodePermintaan}
                      </p>
                      <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#6b5040' }}>
                        {new Date(row.createdAt).toLocaleDateString('id-ID')}
                        {' · '}
                        {row.jumlahItem} item
                        {' · '}
                        {row.totalUnit} unit
                      </p>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    {row.tugasStatus && ['DIAMBIL', 'SEDANG_DIANTAR'].includes(row.tugasStatus)
                      ? <StatusBadge type="tugas" value={row.tugasStatus} />
                      : <StatusBadge type="admin" value={row.statusAdmin} />
                    }
                    <ChevronRight size={14} style={{ color: '#9e8070' }} />
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* CTA Banner */}
      <div style={{
        background: '#fff', border: '1px solid #e8ddd0', borderRadius: '13px',
        padding: '18px 22px', boxShadow: '0 1px 2px rgba(42,26,10,.05), 0 1px 3px rgba(42,26,10,.04)',
        display: 'flex', alignItems: 'center', gap: '16px',
        marginTop: '8px',
      }}>
        <div style={{
          width: '40px', height: '40px', borderRadius: '10px', flexShrink: 0,
          background: '#fef3c7', color: '#b45309',
          display: 'grid', placeItems: 'center',
        }}>
          <Package size={20} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ margin: 0, fontWeight: 700, fontSize: '14px', color: '#2a1a0a' }}>
            Butuh ATK baru?
          </p>
          <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#6b5040' }}>
            Telusuri katalog dan ajukan permintaan dalam hitungan detik.
          </p>
        </div>
        <button
          onClick={() => navigate('/staff/barang')}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: '6px',
            padding: '9px 16px', borderRadius: '9px', border: 0,
            background: '#d97706', color: '#fff', cursor: 'pointer',
            fontSize: '13px', fontWeight: 600, whiteSpace: 'nowrap', fontFamily: 'inherit',
            transition: 'background .14s',
          }}
          onMouseEnter={e => e.currentTarget.style.background = '#b45309'}
          onMouseLeave={e => e.currentTarget.style.background = '#d97706'}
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
