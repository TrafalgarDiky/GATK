// Status config consumed by StatusBadge.jsx (M2).
// variant maps to shadcn Badge variant or a custom semantic color key.

export const STATUS_ADMIN = {
  MENUNGGU_ADMIN: { label: 'Menunggu', variant: 'warning' },
  DISETUJUI_ADMIN: { label: 'Disetujui', variant: 'success' },
  DITOLAK_ADMIN: { label: 'Ditolak', variant: 'destructive' },
  SELESAI: { label: 'Selesai', variant: 'secondary' },
}

export const STATUS_TUGAS = {
  MENUNGGU: { label: 'Menunggu', variant: 'warning' },
  DIAMBIL: { label: 'Diambil', variant: 'info' },
  SEDANG_DIANTAR: { label: 'Sedang Diantar', variant: 'transit' },
  SELESAI: { label: 'Selesai', variant: 'success' },
}

export const STATUS_AKUN = {
  BELUM_VERIFIKASI: { label: 'Menunggu Verifikasi', variant: 'warning' },
  AKTIF: { label: 'Aktif', variant: 'success' },
  DITOLAK: { label: 'Ditolak', variant: 'destructive' },
}

export function getStatusConfig(statusMap, value) {
  return statusMap[value] ?? { label: value, variant: 'secondary' }
}
