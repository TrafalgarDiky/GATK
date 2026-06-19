/**
 * src/validators/dashboard.schema.js
 *
 * Zod schema untuk endpoint dashboard (Phase 6).
 */

import { z } from 'zod';

// =============================================================
// Constants
// =============================================================

/** Default window jika tidak ada query param. */
export const DASHBOARD_ADMIN_MOVEMENT_WINDOW_DAYS = 7;

/** Nilai days yang diizinkan untuk filter chart. */
export const ALLOWED_DAYS = [7, 14, 30];

// =============================================================
// Query schema -- admin dashboard
// =============================================================

export const adminDashboardQuerySchema = z.object({
  days: z
    .string()
    .optional()
    .transform((v) => (v ? parseInt(v, 10) : DASHBOARD_ADMIN_MOVEMENT_WINDOW_DAYS))
    .refine((v) => ALLOWED_DAYS.includes(v), {
      message: `days harus salah satu dari: ${ALLOWED_DAYS.join(', ')}`,
    }),
});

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
