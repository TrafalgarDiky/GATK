import { useState, useEffect } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from '@/hooks/useAuth'
import {
  usePermintaanById,
  useLockPermintaan,
  useUnlockPermintaan,
  useApprovePermintaan,
  useRejectPermintaan,
} from '@/hooks/usePermintaan'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { CodePill } from '@/components/shared/GatkUI'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { RejectReasonHint } from '@/components/shared/RejectReasonHint'
import { REJECT_REASON_MIN, isRejectReasonTooShort, rejectReasonBorder } from '@/utils/rejectReason'

// ── helpers ──────────────────────────────────────────────────
function fmtDate(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('id-ID', {
    day: '2-digit', month: 'long', year: 'numeric',
  })
}

// ── button primitives (local, no import overhead) ────────────
function Btn({ onClick, disabled, variant = 'outline', children }) {
  const styles = {
    primary: {
      background: disabled ? '#98a2b3' : '#2563eb', color: '#fff', border: 'none',
      boxShadow: '0 1px 2px rgba(37,99,235,.25)',
    },
    dark: {
      background: disabled ? '#98a2b3' : '#0e1726', color: '#fff', border: 'none',
    },
    outline: {
      background: '#fff', color: '#0e1726', border: '1px solid #e4e8ee',
    },
    danger: {
      background: '#fff', color: '#c0341b', border: '1px solid #f4c2b8',
    },
  }
  const s = styles[variant]
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '7px',
        height: '40px', padding: '0 16px', borderRadius: '10px',
        fontSize: '13.5px', fontWeight: 600, cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background .15s', fontFamily: 'inherit', whiteSpace: 'nowrap',
        ...s,
      }}
      onMouseEnter={e => {
        if (disabled) return
        if (variant === 'primary') e.currentTarget.style.background = '#1d4fd7'
        if (variant === 'dark')    e.currentTarget.style.background = '#1f2b41'
        if (variant === 'outline') e.currentTarget.style.background = '#f7f9fb'
        if (variant === 'danger')  { e.currentTarget.style.background = '#fce4df'; e.currentTarget.style.borderColor = '#c0341b' }
      }}
      onMouseLeave={e => {
        if (disabled) return
        if (variant === 'primary') e.currentTarget.style.background = '#2563eb'
        if (variant === 'dark')    e.currentTarget.style.background = '#0e1726'
        if (variant === 'outline') e.currentTarget.style.background = '#fff'
        if (variant === 'danger')  { e.currentTarget.style.background = '#fff'; e.currentTarget.style.borderColor = '#f4c2b8' }
      }}
    >
      {children}
    </button>
  )
}

// ── InfoRow ──────────────────────────────────────────────────
function InfoRow({ label, children }) {
  return (
    <div>
      <div style={{ fontSize: '12px', color: '#6b7689', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontWeight: 500, color: '#0e1726', fontSize: '13.5px' }}>{children}</div>
    </div>
  )
}

// ── Main component ────────────────────────────────────────────
export function PermintaanDetailDialog({ id, open, onOpenChange }) {
  const { user } = useAuth()

  const { data: permintaan, isLoading, refetch, dataUpdatedAt } = usePermintaanById(id)
  const { mutate: doLock,    isPending: locking   } = useLockPermintaan()
  const { mutate: doUnlock } = useUnlockPermintaan()
  const { mutate: doApprove, isPending: approving } = useApprovePermintaan()
  const { mutate: doReject,  isPending: rejecting  } = useRejectPermintaan()

  const [step,         setStep]         = useState('view') // 'view' | 'reject'
  const [rejectReason, setRejectReason] = useState('')
  const [reasonFocused, setReasonFocused] = useState(false)

  // Reset step on open/id change
  useEffect(() => {
    if (open) { setStep('view'); setRejectReason('') }
  }, [open, id])

  if (!open) return null

  const isMenunggu      = permintaan?.statusAdmin === 'MENUNGGU_ADMIN'
  const LOCK_TTL_MS  = 15 * 60 * 1000
  const isLockActive = !!permintaan?.lockedAt &&
    dataUpdatedAt - new Date(permintaan.lockedAt).getTime() < LOCK_TTL_MS
  const isLockedByMe    = isLockActive && permintaan?.assignedAdminId === user?.id
  const isLockedByOther = isLockActive && permintaan?.assignedAdminId !== user?.id
  const canAct          = isLockedByMe && isMenunggu
  const showRejection   = permintaan?.catatanAdmin && permintaan?.statusAdmin === 'DITOLAK_ADMIN'

  function releaseLockIfHeld() {
    if (step === 'reject' && isLockedByMe && isMenunggu) doUnlock({ id })
  }

  function handleOpenChange(v) {
    if (!v) releaseLockIfHeld()
    onOpenChange(v)
  }

  function withLock(cb) {
    if (canAct) { cb(); return }
    doLock({ id }, {
      onSuccess: () => { refetch(); cb() },
      onError: () => toast.error('Gagal memproses, coba lagi'),
    })
  }

  function handleSetujui() {
    withLock(() => {
      doApprove({ id }, {
        onSuccess: () => { toast.success('Permintaan disetujui'); onOpenChange(false) },
        onError: err => {
          const code = err.response?.data?.error?.code
          toast.error(code === 'PERMINTAAN_LOCK_EXPIRED' ? 'Sesi habis, coba lagi' : 'Gagal menyetujui')
          refetch()
        },
      })
    })
  }

  function handleTolakClick() {
    withLock(() => setStep('reject'))
  }

  function handleReject() {
    if (rejectReason.trim().length < REJECT_REASON_MIN) { toast.error(`Alasan terlalu pendek, minimal ${REJECT_REASON_MIN} karakter`); return }
    doReject({ id, body: { catatanAdmin: rejectReason } }, {
      onSuccess: () => { toast.success('Permintaan ditolak'); onOpenChange(false) },
      onError: err => {
        const code = err.response?.data?.error?.code
        toast.error(code === 'PERMINTAAN_LOCK_EXPIRED' ? 'Sesi habis, coba lagi' : 'Gagal menolak')
        setStep('view')
      },
    })
  }

  // ── Render ─────────────────────────────────────────────────
  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent style={{
        maxWidth: '540px',
        padding: 0,
        borderRadius: '18px',
        border: '1px solid #e4e8ee',
        boxShadow: '0 24px 60px -18px rgba(14,23,38,.34)',
        overflow: 'hidden',
        gap: 0,
      }}>
        {/* ── Header ─── */}
        <div style={{
          padding: '20px 24px 20px',
          borderBottom: '1px solid #eef1f5',
          paddingRight: '52px',
        }}>
          <h3 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#0e1726' }}>
            {isLoading ? '—' : (permintaan?.kodePermintaan ?? '—')}
          </h3>
          <p style={{ margin: '3px 0 0', fontSize: '12.5px', color: '#6b7689' }}>
            Detail permintaan ATK
          </p>
        </div>

        {/* ── Body ─── */}
        <div style={{ padding: '22px 24px', maxHeight: '60vh', overflowY: 'auto' }}>
          {isLoading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {[160, 100, 200].map(w => (
                <div key={w} style={{ height: '14px', width: `${w}px`, background: '#f7f9fb', borderRadius: '7px' }} />
              ))}
            </div>
          ) : !permintaan ? (
            <p style={{ margin: 0, textAlign: 'center', color: '#6b7689' }}>Permintaan tidak ditemukan.</p>
          ) : (
            <>
              {/* Lock banner — only when locked by another admin */}
              {isMenunggu && isLockedByOther && (
                <div style={{ marginBottom: '18px', padding: '11px 14px', borderRadius: '10px', background: '#fcefcf', border: '1px solid #f3dca0', color: '#b45309', fontSize: '13px' }}>
                  Sedang direview oleh admin lain. Silakan tunggu hingga sesi berakhir.
                </div>
              )}

              {/* Rejection note */}
              {showRejection && (
                <div style={{ marginBottom: '18px', padding: '12px 14px', borderRadius: '10px', background: '#fce4df', border: '1px solid #f4c2b8', color: '#c0341b', fontSize: '13.5px' }}>
                  <p style={{ margin: '0 0 3px', fontWeight: 700 }}>Alasan Penolakan</p>
                  <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{permintaan.catatanAdmin}</p>
                </div>
              )}

              {/* Info grid — 2×2 */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px 20px', marginBottom: '18px' }}>
                <InfoRow label="Peminta">
                  <b style={{ fontWeight: 600 }}>{permintaan.peminta?.nama ?? '—'}</b>
                </InfoRow>
                <InfoRow label="Divisi / Lokasi">
                  {permintaan.peminta?.divisi ?? '—'}
                </InfoRow>
                <InfoRow label="Tanggal Pengajuan">
                  <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>
                    {fmtDate(permintaan.createdAt)}
                  </span>
                </InfoRow>
                <InfoRow label="Status">
                  <StatusBadge type="admin" value={permintaan.statusAdmin} />
                </InfoRow>
              </div>

              {/* Items table */}
              <div style={{ border: '1px solid #e4e8ee', borderRadius: '10px', overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13.5px' }}>
                  <thead>
                    <tr>
                      {[['Kode', 'left'], ['Nama Barang', 'left'], ['Jumlah', 'right'], ['Satuan', 'left']].map(([h, align]) => (
                        <th key={h} style={{
                          padding: '10px 14px', textAlign: align,
                          fontSize: '11px', fontWeight: 700, letterSpacing: '.07em',
                          textTransform: 'uppercase', color: '#6b7689',
                          borderBottom: '1px solid #e4e8ee', background: '#f7f9fb',
                          whiteSpace: 'nowrap',
                        }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(permintaan.items ?? []).map((item, i, arr) => (
                      <tr
                        key={item.id}
                        style={{ transition: 'background .12s' }}
                        onMouseEnter={e => e.currentTarget.style.background = '#f7f9fb'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                      >
                        <td style={{ padding: '12px 14px', borderBottom: i < arr.length - 1 ? '1px solid #eef1f5' : 0 }}>
                          <CodePill>{item.barang?.kodeBarang ?? '—'}</CodePill>
                        </td>
                        <td style={{ padding: '12px 14px', borderBottom: i < arr.length - 1 ? '1px solid #eef1f5' : 0, fontWeight: 600, color: '#0e1726' }}>
                          {item.barang?.namaBarang ?? '—'}
                        </td>
                        <td style={{ padding: '12px 14px', borderBottom: i < arr.length - 1 ? '1px solid #eef1f5' : 0, textAlign: 'right', fontFamily: "'JetBrains Mono', monospace", fontWeight: 600 }}>
                          {item.jumlahDiminta}
                        </td>
                        <td style={{ padding: '12px 14px', borderBottom: i < arr.length - 1 ? '1px solid #eef1f5' : 0, color: '#6b7689' }}>
                          {item.barang?.satuan ?? '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Reject reason textarea */}
              {step === 'reject' && (
                <div style={{ marginTop: '18px', display: 'flex', flexDirection: 'column', gap: '7px' }}>
                  <label style={{ fontSize: '12.5px', fontWeight: 600, color: '#3c4658' }}>
                    Alasan Penolakan
                  </label>
                  <textarea
                    rows={4}
                    maxLength={500}
                    placeholder="Masukkan alasan penolakan (minimal 5 karakter)…"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    aria-invalid={isRejectReasonTooShort(rejectReason)}
                    style={{
                      width: '100%', borderRadius: '10px',
                      border: `1px solid ${rejectReasonBorder(rejectReason, reasonFocused)}`,
                      boxShadow: reasonFocused
                        ? (isRejectReasonTooShort(rejectReason) ? '0 0 0 3.5px rgba(229,72,77,.14)' : '0 0 0 3.5px rgba(37,99,235,.14)')
                        : 'none',
                      padding: '10px 13px', fontSize: '13.5px', color: '#0e1726',
                      background: '#fff', outline: 'none', resize: 'none',
                      fontFamily: 'inherit', boxSizing: 'border-box',
                      transition: 'border-color .14s, box-shadow .14s',
                    }}
                    onFocus={() => setReasonFocused(true)}
                    onBlur={() => setReasonFocused(false)}
                  />
                  <RejectReasonHint reason={rejectReason} />
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Footer ─── */}
        <div style={{
          padding: '14px 24px',
          borderTop: '1px solid #eef1f5',
          background: '#f7f9fb',
          display: 'flex', gap: '10px', justifyContent: 'flex-end',
          borderRadius: '0 0 18px 18px',
        }}>
          {!permintaan || !isMenunggu ? (
            <Btn variant="dark" onClick={() => handleOpenChange(false)}>Tutup</Btn>
          ) : step === 'reject' ? (
            <>
              <Btn variant="outline" onClick={() => { releaseLockIfHeld(); setStep('view'); setRejectReason('') }}>
                Batal
              </Btn>
              <Btn variant="danger" onClick={handleReject} disabled={rejecting || rejectReason.trim().length < REJECT_REASON_MIN}>
                {rejecting ? 'Memproses…' : 'Konfirmasi Tolak'}
              </Btn>
            </>
          ) : isLockedByOther ? (
            <Btn variant="dark" onClick={() => handleOpenChange(false)}>Tutup</Btn>
          ) : (
            <>
              <Btn variant="danger" onClick={handleTolakClick} disabled={locking || rejecting}>
                {locking ? 'Memproses…' : 'Tolak'}
              </Btn>
              <Btn variant="primary" onClick={handleSetujui} disabled={locking || approving}>
                {locking || approving ? 'Memproses…' : '✓ Setujui'}
              </Btn>
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
