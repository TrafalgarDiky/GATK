import { useState, useRef } from 'react'
import { useSearchParams } from 'react-router-dom'
import toast from 'react-hot-toast'
import { Search, ChevronDown, X } from 'lucide-react'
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
        background: 'rgba(14,23,38,.45)', backdropFilter: 'blur(2px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px',
      }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{
          background: '#fff', borderRadius: '16px', width: '100%', maxWidth: '520px',
          boxShadow: '0 20px 60px rgba(14,23,38,.18)', overflow: 'hidden',
        }}
      >
        {/* Header */}
        <div style={{
          padding: '22px 24px 18px', borderBottom: '1px solid #eef1f5',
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
              color: '#6b7689', flexShrink: 0,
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
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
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
              <div style={{ border: '1px solid #e4e8ee', borderRadius: '10px', overflow: 'hidden' }}>
                <div style={{
                  display: 'grid', gridTemplateColumns: '110px 1fr 64px 64px',
                  background: '#f7f9fb', padding: '9px 14px', borderBottom: '1px solid #e4e8ee',
                }}>
                  {['KODE', 'BARANG', 'JUMLAH', 'SATUAN'].map(col => (
                    <span key={col} style={{ fontSize: '11px', fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: '#6b7689' }}>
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
                      borderBottom: i < arr.length - 1 ? '1px solid #eef1f5' : 'none',
                    }}
                  >
                    <span style={{
                      display: 'inline-flex', padding: '3px 8px', borderRadius: '6px',
                      background: '#e7eefe', color: '#2563eb',
                      fontSize: '12px', fontWeight: 700,
                      fontFamily: "'JetBrains Mono', monospace", width: 'fit-content',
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
              background: '#0e1726', color: '#fff', cursor: 'pointer',
              fontSize: '14px', fontWeight: 700, fontFamily: 'inherit',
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
            color: '#98a2b3', pointerEvents: 'none',
          }} />
          <input
            value={searchInput}
            onChange={e => handleSearch(e.target.value)}
            placeholder="Cari kode permintaan..."
            style={{
              height: '42px', padding: '0 13px 0 39px', borderRadius: '10px',
              border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
              fontSize: '13.5px', width: '100%', outline: 'none', fontFamily: 'inherit',
              transition: 'border-color .14s, box-shadow .14s',
            }}
            onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
            onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
          />
        </div>

        <div style={{ position: 'relative', flexShrink: 0 }}>
          <select
            value={status}
            onChange={e => setParam('status', e.target.value)}
            style={{
              height: '42px', padding: '0 36px 0 14px', borderRadius: '10px',
              border: '1px solid #e4e8ee', background: '#fff', color: '#0e1726',
              fontSize: '13.5px', outline: 'none', cursor: 'pointer',
              appearance: 'none', fontFamily: 'inherit', minWidth: '160px',
              transition: 'border-color .14s, box-shadow .14s',
            }}
            onFocus={e => { e.target.style.borderColor = '#2563eb'; e.target.style.boxShadow = '0 0 0 3.5px rgba(37,99,235,.14)' }}
            onBlur={e => { e.target.style.borderColor = '#e4e8ee'; e.target.style.boxShadow = 'none' }}
          >
            <option value="">Semua Status</option>
            {STATUS_OPTIONS.map(opt => (
              <option key={opt.value} value={opt.value}>{opt.label}</option>
            ))}
          </select>
          <ChevronDown size={15} style={{
            position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)',
            color: '#6b7689', pointerEvents: 'none',
          }} />
        </div>
      </div>

      {/* Table card */}
      <div style={{
        background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px',
        boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)',
        overflow: 'hidden',
      }}>
        {/* Table head */}
        <div style={{
          display: 'grid', gridTemplateColumns: '52px 1fr 120px 80px 140px 180px',
          padding: '10px 20px', background: '#f7f9fb', borderBottom: '1px solid #eef1f5',
        }}>
          {['NO', 'KODE PERMINTAAN', 'TANGGAL', 'ITEM', 'STATUS', 'AKSI'].map(col => (
            <span key={col} style={{
              fontSize: '11px', fontWeight: 700, letterSpacing: '.08em',
              textTransform: 'uppercase', color: '#6b7689',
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
            <p style={{ margin: 0, fontSize: '14px', fontWeight: 700, color: '#0e1726' }}>
              Belum ada permintaan
            </p>
            <p style={{ margin: '4px 0 0', fontSize: '13px', color: '#6b7689' }}>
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
                borderBottom: i < rows.length - 1 ? '1px solid #eef1f5' : 'none',
                transition: 'background .1s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#fafbfc'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              {/* NO */}
              <span style={{
                fontSize: '12px', fontWeight: 600, color: '#98a2b3',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {String((page - 1) * LIMIT + i + 1).padStart(2, '0')}
              </span>

              {/* KODE */}
              <span style={{
                display: 'inline-flex', padding: '3px 10px', borderRadius: '7px',
                background: '#e7eefe', color: '#2563eb',
                fontSize: '12.5px', fontWeight: 700,
                fontFamily: "'JetBrains Mono', monospace", width: 'fit-content',
              }}>
                {row.kodePermintaan}
              </span>

              {/* TANGGAL */}
              <span style={{ fontSize: '13px', color: '#3c4658' }}>
                {new Date(row.createdAt).toLocaleDateString('id-ID')}
              </span>

              {/* ITEM */}
              <span style={{
                fontSize: '13.5px', fontWeight: 700, color: '#0e1726',
                fontFamily: "'JetBrains Mono', monospace",
              }}>
                {row.itemCount ?? '—'} item
              </span>

              {/* STATUS */}
              <div>
                <StatusBadge type="admin" value={row.statusAdmin} />
              </div>

              {/* AKSI */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => setSelectedId(row.id)}
                  style={{
                    padding: '6px 14px', borderRadius: '8px',
                    border: '1px solid #e4e8ee', background: '#fff',
                    fontSize: '13px', fontWeight: 500, color: '#3c4658',
                    cursor: 'pointer', fontFamily: 'inherit', transition: 'background .12s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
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
                width: '34px', height: '34px', borderRadius: '8px', border: '1px solid #e4e8ee',
                background: p === page ? '#2563eb' : '#fff',
                color: p === page ? '#fff' : '#3c4658',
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
