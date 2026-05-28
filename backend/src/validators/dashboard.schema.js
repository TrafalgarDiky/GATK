/**
 * src/validators/dashboard.schema.js
 *
 * Zod schema untuk endpoint dashboard (Phase 6).
 * Step 6.1: admin tanpa query params (window pergerakan stok fixed 7 hari).
 */

// =============================================================
// Constants -- locked Phase 6 dashboard admin
// =============================================================

/** Window agregat pergerakan stok & distribusi selesai di dashboard admin. */
export const DASHBOARD_ADMIN_MOVEMENT_WINDOW_DAYS = 7;

/** Maksimal baris permintaan terbaru di dashboard staff (L5). */
export const DASHBOARD_STAFF_RECENT_LIMIT = 5;

/** Semua status_admin untuk summary staff (selalu ada di response, default 0). */
export const DASHBOARD_STAFF_STATUS_KEYS = [
  'MENUNGGU_ADMIN',
  'DISETUJUI_ADMIN',
  'DITOLAK_ADMIN',
  'SELESAI',
];

/** Window completedLast7Days di dashboard petugas (L6). */
export const DASHBOARD_PETUGAS_COMPLETED_WINDOW_DAYS = 7;
