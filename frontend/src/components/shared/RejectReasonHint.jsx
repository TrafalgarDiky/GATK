import { AlertCircle } from 'lucide-react'
import { REJECT_REASON_MIN, REJECT_REASON_MAX, isRejectReasonTooShort } from '@/utils/rejectReason'

/**
 * Baris di bawah textarea alasan penolakan:
 * peringatan "terlalu pendek" (kiri) + penghitung karakter (kanan).
 */
export function RejectReasonHint({ reason }) {
  const len      = reason.trim().length
  const tooShort = isRejectReasonTooShort(reason)

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
      {tooShort ? (
        <p role="alert" style={{ margin: 0, display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '12px', fontWeight: 500, color: '#c0341b' }}>
          <AlertCircle size={13} style={{ flexShrink: 0 }} />
          Alasan terlalu pendek, minimal {REJECT_REASON_MIN} karakter (kurang {REJECT_REASON_MIN - len} lagi).
        </p>
      ) : <span />}
      <p style={{ margin: 0, fontSize: '11.5px', color: tooShort ? '#c0341b' : '#98a2b3', flexShrink: 0 }}>
        {reason.length}/{REJECT_REASON_MAX}
      </p>
    </div>
  )
}
