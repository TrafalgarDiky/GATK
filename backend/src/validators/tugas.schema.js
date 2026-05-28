/**
 * src/validators/tugas.schema.js
 *
 * Zod schema untuk endpoint tugas (Phase 5).
 * Dipakai di controllers/tugas.controller.js lewat .parse().
 */

import { z } from 'zod';

// =============================================================
// Constants -- single source of truth (locked Phase 5)
// =============================================================

export const LIST_TUGAS_DEFAULT_PAGE = 1;
export const LIST_TUGAS_DEFAULT_LIMIT = 10;
export const LIST_TUGAS_MAX_LIMIT = 50;

const STATUS_TUGAS_VALUES = ['MENUNGGU', 'DIAMBIL', 'SEDANG_DIANTAR', 'SELESAI'];

// =============================================================
// List Tugas Schema -- GET /api/v1/tugas/* (query params)
// =============================================================

/**
 * Validasi query list tugas (available / me / history / monitoring).
 *
 *   page  -> default 1
 *   limit -> default 10, max 50
 */
export const listTugasSchema = z.object({
  page: z.coerce
    .number({ message: 'page harus angka' })
    .int('page harus bilangan bulat')
    .min(1, 'page minimal 1')
    .default(LIST_TUGAS_DEFAULT_PAGE),

  limit: z.coerce
    .number({ message: 'limit harus angka' })
    .int('limit harus bilangan bulat')
    .min(1, 'limit minimal 1')
    .max(LIST_TUGAS_MAX_LIMIT, `limit maksimal ${LIST_TUGAS_MAX_LIMIT}`)
    .default(LIST_TUGAS_DEFAULT_LIMIT),
});

// =============================================================
// Monitoring Schema -- GET /api/v1/tugas/monitoring (ADMIN)
// =============================================================

/**
 * Validasi query monitoring tugas (ADMIN only).
 *
 *   page   -> default 1
 *   limit  -> default 10, max 50
 *   search -> optional kode permintaan + nama peminta
 *   status -> optional filter status_tugas
 */
export const listTugasMonitoringSchema = listTugasSchema.extend({
  search: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value)),

  status: z
    .enum(STATUS_TUGAS_VALUES, {
      message:
        'status harus salah satu dari: MENUNGGU, DIAMBIL, SEDANG_DIANTAR, SELESAI',
    })
    .optional(),
});
