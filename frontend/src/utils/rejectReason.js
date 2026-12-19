/** Sesuai backend rejectPermintaanSchema: catatanAdmin min 5, max 500 karakter. */
export const REJECT_REASON_MIN = 5
export const REJECT_REASON_MAX = 500

/** True bila alasan sudah diisi tapi masih kurang dari batas minimal. */
export function isRejectReasonTooShort(reason) {
  const len = reason.trim().length
  return len > 0 && len < REJECT_REASON_MIN
}

/** Warna border textarea alasan penolakan (merah bila terlalu pendek). */
export function rejectReasonBorder(reason, focused) {
  if (isRejectReasonTooShort(reason)) return '#e5484d'
  return focused ? '#2563eb' : '#e4e8ee'
}
