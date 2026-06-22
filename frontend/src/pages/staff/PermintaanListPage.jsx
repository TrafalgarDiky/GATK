import { useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Search, ChevronDown, X, Truck, UserCheck, Clock } from 'lucide-react'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { usePermintaanList, usePermintaanById, useCancelPermintaan } from '@/hooks/usePermintaan'

const STATUS_OPTIONS = [
  { value: 'MENUNGGU_ADMIN',  label: 'Menunggu' },
  { value: 'DISETUJUI_ADMIN', label: 'Disetujui' },
  { value: 'DITOLAK',         label: 'Ditolak' },
  { value: 'SELESAI',         label: 'Selesai' },
  { value: 'DIBATALKAN',      label: 'Dibatalkan' },
]

const LIMIT = 10

// ── Detail Modal ──────────────────────────────────────────────
function PermintaanDetailModal({ id, onClose, onCancelSuccess }) {
  const { data, isLoading, isError } = usePermintaanById(id)
  const cancelMutation = useCancelPermintaan()

  const handleCancel = () => cancelMutation.mutate({ id }, {
    onSuccess: () => {
      toast.success('Permintaan berhasil dibatalkan.')
      onCancelSuccess?.()
      onClose()
    },
    onError: () => toast.error('Gagal membatalkan permintaan.'),
  })

  function formatDateTime(iso) {
    const d = new Date(iso)
    return (
      d.toLocaleDateString('id-ID') + ',  ' +
      d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')
    )
  }

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', inset: 0, zIndex: 1000,
        background: 'rgba(42,26,10,.45)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '520px',
          boxShadow: '0 20px 60px rgba(42,26,10,.20)', overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '22px 24px 18px', borderBottom: '1px solid #ede6dc',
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
              color: '#6b5040', flexShrink: 0,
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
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
              <div style={{ border: '1px solid #e8ddd0', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{
                  display: 'grid', gridTemplateColumns: '110px 1fr 64px 64px',
                  background: '#f5efe7', padding: '9px 14px', borderBottom: '1px solid #e8ddd0',
                }}>
                  {['KODE', 'BARANG', 'JUMLAH', 'SATUAN'].map(col => (
                    <span key={col} style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#6b5040' }}>
                      {col}
                    </span>
                  ))}
                </div>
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
                      display: 'inline-flex', padding: '3px 8px', borderRadius: '6px',
                      background: '#fef3c7', color: '#92400e',
                      fontSize: '12px', fontWeight: 700,
                      fontFamily: "'JetBrains Mono', monospace", width: 'fit-content',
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
                  marginTop: '14px', borderRadius: '10px', padding: '13px 16px',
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
                    {/* Header */}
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
                    {/* Content */}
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
        <div style={{ padding: '0 24px 22px', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          {data?.statusAdmin === 'MENUNGGU_ADMIN' && (
            <button
              onClick={handleCancel}
              disabled={cancelMutation.isPending}
              style={{
                padding: '10px 20px', borderRadius: '10px',
                border: '1px solid #f4c2b8',
                background: cancelMutation.isPending ? '#fce4df' : '#fff',
                color: '#c0341b', cursor: cancelMutation.isPending ? 'not-allowed' : 'pointer',
                fontSize: '14px', fontWeight: 600, fontFamily: 'inherit',
                opacity: cancelMutation.isPending ? .7 : 1,
              }}
              onMouseEnter={e => { if (!cancelMutation.isPending) e.currentTarget.style.background = '#fce4df' }}
              onMouseLeave={e => { if (!cancelMutation.isPending) e.currentTarget.style.background = '#fff' }}
            >
              {cancelMutation.isPending ? 'Membatalkan...' : 'Batalkan Permintaan'}
            </button>
          )}
          <button
            onClick={onClose}
            style={{
              padding: '10px 28px', borderRadius: '10px', border: 0,
              background: '#2a1a0a', color: '#fff', cursor: 'pointer',
              fontSize: '14px', fontWeight: 700, fontFamily: 'inherit',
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
export default function PermintaanListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchInput, setSearchInput] = useState(searchParams.get('search') || '')
  const [selectedId, setSelectedId] = useState(null)
  const debounceRef = useRef(null)

  const cancelMutation = useCancelPermintaan()

  const page   = parseInt(searchParams.get('page') || '1', 10)
  const status = searchParams.get('status') || ''
  const search = searchParams.get('search') || ''

  const params = { page, limit: LIMIT, ...(status && { status }), ...(search && { search }) }
  const { data, isLoading } = usePermintaanList(params)
  const rows = data?.items ?? []
  const meta = data?.meta ?? {}

  function setParam(key, value) {
    setSearchParams(prev => {
      const next = new URLSearchParams(prev)
      value ? next.set(key, value) : next.delete(key)
      if (key !== 'page') next.set('page', '1')
      return next
    })
  }

  function handleSearch(val) {
    setSearchInput(val)
    clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => setParam('search', val.trim()), 400)
  }

  function handleCancelRow(row) {
    cancelMutation.mutate({ id: row.id }, {
      onSuccess: () => toast.success(`Permintaan ${row.kodePermintaan} berhasil dibatalkan.`),
      onError: (err) => toast.error(err.response?.data?.error?.message ?? 'Gagal membatalkan.'),
    })
  }

  const totalPages = meta.totalPages ?? 1

  return (
    <>
      <PageHeader title="Riwayat Permintaan" subtitle="Daftar permintaan ATK yang telah Anda ajukan" />

      {/* Toolbar */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: '1 1 280px', maxWidth: '420px' }}>
          <Search size={16} style={{
            position: 'absolute', left: '13px', top: '50%', transform: 'translateY(-50%)',
            color: '#9e8070', pointerEvents: 'none',
          }} />
          <input
            value={searchInput}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Cari kode permintaan..."
            style={{
              height: '42px', padding: '0 13px 0 39px', borderRadius: '10px',
              border: '1px solid #e8ddd0', background: '#fff', color: '#2a1a0a',
              fontSize: '13.5px', width: '100%', outline: 'none', fontFamily: 'inherit',
              transition: 'border-color .14s, box-shadow .14s',
            }}
            onFocus={e => { e.target.style.borderColor = '#d97706'; e.target.style.boxShadow = '0 0 0 3.5px rgba(217,119,6,.18)' }}
            onBlur={e => { e.target.style.borderColor = '#e8ddd0'; e.target.style.boxShadow = 'none' }}
          />
        </div>

        <div style={{ position: 'relative', flexShrink: 0 }}>
          <select
            value={status}
            onChange={e => setParam('status', e.target.value)}
            style={{
              height: '42px', padding: '0 36px 0 14px', borderRadius: '10px',
              border: '1px solid #e8ddd0', background: '#fff', color: '#2a1a0a',
              fontSize: '13.5px', outline: 'none', cursor: 'pointer',
              appearance: 'none', fontFamily: 'inherit', minWidth: '160px',
              transition: 'border-color .14s, box-shadow .14s',
            }}
            onFocus={e => { e.target.style.borderColor = '#d97706'; e.target.style.boxShadow = '0 0 0 3.5px rgba(217,119,6,.18)' }}
            onBlur={e => { e.target.style.borderColor = '#e8ddd0'; e.target.style.boxShadow = 'none' }}
          >
            <option value="">Semua Status</option>
            {STATUS_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <ChevronDown size={15} style={{
            position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
            color: '#6b5040', pointerEvents: 'none',
          }} />
        </div>
      </div>

      {/* Table card */}
      <div style={{
        background: '#fff', border: '1px solid #e8ddd0', borderRadius: '13px',
        boxShadow: '0 1px 2px rgba(42,26,10,.05), 0 1px 3px rgba(42,26,10,.04)',
        overflow: 'hidden',
      }}>
        {/* Table head */}
        <div style={{
          display: 'grid', gridTemplateColumns: '52px 1fr 120px 80px 140px 180px',
          padding: '10px 20px', background: '#f5efe7', borderBottom: '1px solid #ede6dc',
        }}>
          {['NO', 'KODE PERMINTAAN', 'TANGGAL', 'ITEM', 'STATUS', 'AKSI'].map(col => (
            <span key={col} style={{
              fontSize: '11px', fontWeight: 700, letterSpacing: '.08em',
              textTransform: 'uppercase', color: '#6b5040',
            }}>
              {col}
            </span>
          ))}
        </div>

        {/* Rows */}
        {isLoading ? (
          <div style={{ padding: '20px' }}>
            <LoadingSkeleton variant="list" rows={5} />
          </div>
        ) : rows.length === 0 ? (
          <div style={{ padding: '56px 20px', textAlign: 'center' }}>
            <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#2a1a0a' }}>
              Belum ada permintaan
            </p>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b5040' }}>
              Kunjungi Katalog ATK untuk membuat permintaan.
            </p>
          </div>
        ) : (
          rows.map((row, i) => (
            <div
              key={row.id}
              style={{
                display: 'grid', gridTemplateColumns: '52px 1fr 120px 80px 140px 180px',
                padding: '14px 20px', alignItems: 'center',
                borderBottom: i < rows.length - 1 ? '1px solid #ede6dc' : 'none',
                transition: 'background .1s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#faf6f0'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              {/* NO */}
              <span style={{
                fontSize: '12px', fontWeight: 600, color: '#9e8070',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {String((page - 1) * LIMIT + i + 1).padStart(2, '0')}
              </span>

              {/* KODE */}
              <span style={{
                display: 'inline-flex', padding: '3px 10px', borderRadius: '7px',
                background: '#fef3c7', color: '#92400e',
                fontSize: '12.5px', fontWeight: 700,
                fontFamily: "'JetBrains Mono', monospace", width: 'fit-content',
              }}>
                {row.kodePermintaan}
              </span>

              {/* TANGGAL */}
              <span style={{ fontSize: '13px', color: '#6b4226' }}>
                {new Date(row.createdAt).toLocaleDateString('id-ID')}
              </span>

              {/* ITEM */}
              <span style={{
                fontSize: '13.5px', fontWeight: 700, color: '#2a1a0a',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {row.itemCount ?? '—'} item
              </span>

              {/* STATUS */}
              <div>
                {row.tugasStatus && ['DIAMBIL', 'SEDANG_DIANTAR'].includes(row.tugasStatus)
                  ? <StatusBadge type="tugas" value={row.tugasStatus} />
                  : <StatusBadge type="admin" value={row.statusAdmin} />
                }
              </div>

              {/* AKSI */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => setSelectedId(row.id)}
                  style={{
                    padding: '6px 14px', borderRadius: '8px',
                    border: '1px solid #e8ddd0', background: '#fff',
                    fontSize: '13px', fontWeight: 500, color: '#6b4226',
                    cursor: 'pointer', fontFamily: 'inherit', transition: 'background .12s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f5efe7'}
                  onMouseLeave={e => e.currentTarget.style.background = '#fff'}
                >
                  Detail
                </button>

                {row.statusAdmin === 'MENUNGGU_ADMIN' && (
                  <button
                    onClick={() => handleCancelRow(row)}
                    disabled={cancelMutation.isPending}
                    style={{
                      padding: '6px 14px', borderRadius: '8px',
                      border: '1px solid #f4c2b8', background: '#fff',
                      fontSize: '13px', fontWeight: 500, color: '#c0341b',
                      cursor: cancelMutation.isPending ? 'not-allowed' : 'pointer',
                      fontFamily: 'inherit', transition: 'background .12s',
                      opacity: cancelMutation.isPending ? .6 : 1,
                    }}
                    onMouseEnter={e => { if (!cancelMutation.isPending) e.currentTarget.style.background = '#fce4df' }}
                    onMouseLeave={e => { if (!cancelMutation.isPending) e.currentTarget.style.background = '#fff' }}
                  >
                    Batalkan
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '20px' }}>
          {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
            <button
              key={p}
              onClick={() => setParam('page', String(p))}
              style={{
                width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #e8ddd0',
                background: p === page ? '#d97706' : '#fff',
                color: p === page ? '#fff' : '#6b4226',
                fontSize: '13px', fontWeight: p === page ? 700 : 400,
                cursor: 'pointer', fontFamily: 'inherit',
              }}
            >
              {p}
            </button>
          ))}
        </div>
      )}

      {/* Detail Modal */}
      {selectedId && (
        <PermintaanDetailModal
          id={selectedId}
          onClose={() => setSelectedId(null)}
          onCancelSuccess={() => setSelectedId(null)}
        />
      )}
    </>
  )
}
