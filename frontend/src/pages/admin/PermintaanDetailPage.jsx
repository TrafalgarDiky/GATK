import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  usePermintaanById,
  useLockPermintaan,
  useApprovePermintaan,
  useRejectPermintaan,
} from '@/hooks/usePermintaan'
import { useAuth } from '@/hooks/useAuth'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { LoadingSkeleton } from '@/components/shared/LoadingSkeleton'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { RejectReasonHint } from '@/components/shared/RejectReasonHint'
import { REJECT_REASON_MIN, isRejectReasonTooShort, rejectReasonBorder } from '@/utils/rejectReason'
import { BtnOutline, BtnPrimary, BtnDanger, BtnSuccess, CodePill } from '@/components/shared/GatkUI'

function formatDate(iso) {
  if (!iso) return '-'
  return new Date(iso).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' })
}

function formatCountdown(seconds) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function RejectDialogBody({ rejectReason, setRejectReason }) {
  const [focused, setFocused] = useState(false)
  const tooShort = isRejectReasonTooShort(rejectReason)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <p style={{ margin: 0, fontSize: '13px', color: '#6b7689' }}>
        Berikan alasan penolakan yang jelas agar staff dapat mengetahui perbaikan yang diperlukan.
      </p>
      <textarea
        value={rejectReason}
        onChange={e => setRejectReason(e.target.value)}
        rows={4}
        maxLength={500}
        placeholder="Masukkan alasan penolakan (minimal 5 karakter)..."
        aria-invalid={tooShort}
        style={{
          width: '100%', borderRadius: '10px',
          border: `1px solid ${rejectReasonBorder(rejectReason, focused)}`,
          boxShadow: focused
            ? (tooShort ? '0 0 0 3.5px rgba(229,72,77,.14)' : '0 0 0 3.5px rgba(37,99,235,.14)')
            : 'none',
          background: '#fff', padding: '10px 13px', fontSize: '13.5px',
          color: '#0e1726', outline: 'none', resize: 'none',
          fontFamily: 'inherit', boxSizing: 'border-box',
          transition: 'border-color .14s, box-shadow .14s',
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
      />
      <RejectReasonHint reason={rejectReason} />
    </div>
  )
}

export default function PermintaanDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const { data: permintaan, isLoading, refetch } = usePermintaanById(id)
  const { mutate: doLock,    isPending: locking   } = useLockPermintaan()
  const { mutate: doApprove, isPending: approving } = useApprovePermintaan()
  const { mutate: doReject,  isPending: rejecting } = useRejectPermintaan()

  const [timeLeft,     setTimeLeft]     = useState(0)
  const [showApprove,  setShowApprove]  = useState(false)
  const [showReject,   setShowReject]   = useState(false)
  const [rejectReason, setRejectReason] = useState('')

  // Lock state — backend fields: assignedAdminId, lockedAt (TTL 15 min)
  const isLockedByMe    = permintaan?.assignedAdminId === user?.id
  const isLockedByOther = !!permintaan?.lockedAt && !isLockedByMe
  const canAct = isLockedByMe && timeLeft > 0 && permintaan?.statusAdmin === 'MENUNGGU_ADMIN'

  // Countdown: recalculate from lockedAt + 15min each tick (not decrement)
  useEffect(() => {
    if (!isLockedByMe) { setTimeLeft(0); return }
    const interval = setInterval(() => {
      const expiryMs = new Date(permintaan.lockedAt).getTime() + 900000
      setTimeLeft(Math.max(0, Math.floor((expiryMs - new Date().getTime()) / 1000)))
    }, 1000)
    return () => clearInterval(interval)
  }, [permintaan?.lockedAt, isLockedByMe]) // eslint-disable-line react-hooks/exhaustive-deps

  function handleLock() {
    doLock({ id }, {
      onSuccess: () => refetch(),
      onError: () => toast.error('Gagal mengambil review'),
    })
  }

  function handleApprove() {
    doApprove({ id }, {
      onSuccess: () => { toast.success('Permintaan disetujui'); navigate('/admin/permintaan') },
      onError: (err) => {
        const code = err.response?.data?.error?.code
        toast.error(code === 'PERMINTAAN_LOCK_EXPIRED' ? 'Lock expired, ambil review lagi' : 'Gagal menyetujui permintaan')
        setShowApprove(false)
      },
    })
  }

  function handleReject() {
    if (rejectReason.trim().length < REJECT_REASON_MIN) {
      toast.error(`Alasan terlalu pendek, minimal ${REJECT_REASON_MIN} karakter`)
      return
    }
    doReject({ id, body: { catatanAdmin: rejectReason } }, {
      onSuccess: () => { toast.success('Permintaan ditolak'); navigate('/admin/permintaan') },
      onError: (err) => {
        const code = err.response?.data?.error?.code
        toast.error(code === 'PERMINTAAN_LOCK_EXPIRED' ? 'Lock expired, ambil review lagi' : 'Gagal menolak permintaan')
        setShowReject(false)
      },
    })
  }

  if (isLoading) return <LoadingSkeleton variant="card" />
  if (!permintaan) return <div style={{ textAlign: 'center', color: '#6b7689', padding: '48px 20px' }}>Permintaan tidak ditemukan.</div>

  const isMenunggu      = permintaan.statusAdmin === 'MENUNGGU_ADMIN'
  const isNotLocked     = !permintaan.assignedAdminId || !permintaan.lockedAt
  const lockExpiredOnMe = isLockedByMe && timeLeft === 0
  const showRejection   = permintaan.catatanAdmin && permintaan.statusAdmin === 'DITOLAK_ADMIN'

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <PageHeader
        title={permintaan.kodePermintaan}
        subtitle="Detail permintaan ATK"
        action={<BtnOutline onClick={() => navigate('/admin/permintaan')}>← Kembali</BtnOutline>}
      />

      {/* Lock banner — only while MENUNGGU_ADMIN */}
      {isMenunggu && (
        <div>
          {isLockedByOther && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 16px', borderRadius: '10px', background: '#fcefcf', border: '1px solid #f3dca0', color: '#b45309', fontSize: '13.5px' }}>
              Sedang direview oleh admin lain. Silakan tunggu hingga sesi review berakhir.
            </div>
          )}
          {lockExpiredOnMe && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '12px 16px', borderRadius: '10px', background: '#fce4df', border: '1px solid #f4c2b8', color: '#c0341b', fontSize: '13.5px' }}>
              <span>Sesi review Anda telah berakhir.</span>
              <BtnOutline onClick={handleLock} disabled={locking}>
                {locking ? 'Memproses…' : 'Ambil Review Lagi'}
              </BtnOutline>
            </div>
          )}
          {isLockedByMe && timeLeft > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '12px 16px', borderRadius: '10px', background: '#dcf3e3', border: '1px solid #b7e3c4', color: '#15803d', fontSize: '13.5px' }}>
              <span>
                Anda sedang mereview.{' '}
                <span style={{ fontFamily: "'JetBrains Mono', monospace", fontWeight: 700 }}>{formatCountdown(timeLeft)}</span>{' '}
                tersisa.
              </span>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                <BtnSuccess onClick={() => setShowApprove(true)} disabled={!canAct || approving || rejecting}>
                  Setujui
                </BtnSuccess>
                <BtnDanger onClick={() => setShowReject(true)} disabled={!canAct || approving || rejecting}>
                  Tolak
                </BtnDanger>
              </div>
            </div>
          )}
          {isNotLocked && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '12px 16px', borderRadius: '10px', background: '#f7f9fb', border: '1px solid #e4e8ee', color: '#6b7689', fontSize: '13.5px' }}>
              <span>Permintaan ini belum diproses. Ambil review untuk memulai.</span>
              <BtnPrimary onClick={handleLock} disabled={locking}>
                {locking ? 'Memproses…' : 'Ambil Review'}
              </BtnPrimary>
            </div>
          )}
        </div>
      )}

      {/* Rejection note */}
      {showRejection && (
        <div style={{ borderRadius: '10px', border: '1px solid #f4c2b8', background: '#fce4df', padding: '16px', fontSize: '13.5px', color: '#c0341b' }}>
          <p style={{ margin: '0 0 4px', fontWeight: 700 }}>Alasan Penolakan</p>
          <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{permintaan.catatanAdmin}</p>
        </div>
      )}

      {/* Info card */}
      <div style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', padding: '20px 22px', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)' }}>
        <h2 style={{ margin: '0 0 16px', fontSize: '15.5px', fontWeight: 700, letterSpacing: '-.01em', color: '#0e1726' }}>Informasi Permintaan</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '14px 20px' }}>
          {[
            { label: 'Kode Permintaan', value: <CodePill>{permintaan.kodePermintaan}</CodePill> },
            { label: 'Peminta',         value: <b style={{ fontWeight: 600 }}>{permintaan.peminta?.nama ?? '—'}</b> },
            { label: 'Divisi',          value: permintaan.peminta?.divisi ?? '—' },
            { label: 'Tanggal Pengajuan', value: <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{formatDate(permintaan.createdAt)}</span> },
            { label: 'Status',          value: <StatusBadge type="admin" value={permintaan.statusAdmin} /> },
          ].map(({ label, value }) => (
            <div key={label}>
              <div style={{ fontSize: '12px', color: '#6b7689', marginBottom: '4px' }}>{label}</div>
              <div style={{ fontWeight: 500, color: '#0e1726', fontSize: '13.5px' }}>{value}</div>
            </div>
          ))}
          {permintaan.catatanAdmin && !showRejection && (
            <div style={{ gridColumn: '1 / -1' }}>
              <div style={{ fontSize: '12px', color: '#6b7689', marginBottom: '4px' }}>Catatan Admin</div>
              <div style={{ fontWeight: 500, color: '#0e1726', fontSize: '13.5px' }}>{permintaan.catatanAdmin}</div>
            </div>
          )}
        </div>
      </div>

      {/* Items table */}
      <div style={{ background: '#fff', border: '1px solid #e4e8ee', borderRadius: '13px', overflow: 'hidden', boxShadow: '0 1px 2px rgba(14,23,38,.05), 0 1px 3px rgba(14,23,38,.04)' }}>
        <div style={{ padding: '18px 22px', borderBottom: '1px solid #eef1f5' }}>
          <h2 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, letterSpacing: '-.01em', color: '#0e1726' }}>Daftar Barang</h2>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
            <thead>
              <tr>
                {['Nama Barang', 'Kode', 'Satuan', 'Jumlah'].map((h, i) => (
                  <th key={h} style={{
                    padding: '12px 16px', textAlign: i === 3 ? 'right' : 'left',
                    fontSize: '11px', fontWeight: 700, letterSpacing: '.07em',
                    textTransform: 'uppercase', color: '#6b7689',
                    borderBottom: '1px solid #e4e8ee', background: '#f7f9fb',
                  }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {(permintaan.items ?? []).map(item => (
                <tr key={item.id} style={{ borderBottom: '1px solid #eef1f5', transition: 'background .12s' }}
                  onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                  <td style={{ padding: '14px 16px', fontWeight: 600, color: '#0e1726' }}>{item.barang?.namaBarang ?? '—'}</td>
                  <td style={{ padding: '14px 16px' }}><CodePill>{item.barang?.kodeBarang ?? '—'}</CodePill></td>
                  <td style={{ padding: '14px 16px', color: '#6b7689' }}>{item.barang?.satuan ?? '—'}</td>
                  <td style={{ padding: '14px 16px', textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}>{item.jumlahDiminta}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={showApprove}
        onOpenChange={setShowApprove}
        title="Setujui Permintaan"
        description={`Yakin menyetujui ${permintaan.kodePermintaan}? Stok akan dikurangi dan tugas pengantaran dibuat otomatis.`}
        confirmText="Ya, Setujui"
        onConfirm={handleApprove}
        loading={approving}
        variant="positive"
      />

      <ConfirmDialog
        open={showReject}
        onOpenChange={open => { setShowReject(open); if (!open) setRejectReason('') }}
        title="Tolak Permintaan"
        description={<RejectDialogBody rejectReason={rejectReason} setRejectReason={setRejectReason} />}
        confirmText="Ya, Tolak"
        onConfirm={handleReject}
        loading={rejecting}
        variant="destructive"
      />
    </div>
  )
}
