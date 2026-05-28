/**
 * src/validators/permintaan.schema.js
 *
 * Zod schema untuk endpoint permintaan (Phase 4).
 * Dipakai di controllers/permintaan.controller.js lewat .parse().
 */

import { z } from 'zod';

// =============================================================
// Constants -- single source of truth (locked Phase 4)
// =============================================================

/** Maksimal baris item per permintaan (L7). */
export const PERMINTAAN_MAX_ITEMS = 20;

export const LIST_PERMINTAAN_DEFAULT_PAGE = 1;
export const LIST_PERMINTAAN_DEFAULT_LIMIT = 10;
export const LIST_PERMINTAAN_MAX_LIMIT = 50;

const STATUS_ADMIN_VALUES = [
  'MENUNGGU_ADMIN',
  'DISETUJUI_ADMIN',
  'DITOLAK_ADMIN',
  'SELESAI',
];

// =============================================================
// Item line -- dipakai di create body
// =============================================================

const permintaanItemLineSchema = z.object({
  barangId: z
    .string({ message: 'barangId wajib diisi' })
    .trim()
    .min(1, 'barangId wajib diisi'),

  jumlahDiminta: z.coerce
    .number({ message: 'jumlahDiminta harus angka' })
    .int('jumlahDiminta harus bilangan bulat')
    .min(1, 'jumlahDiminta minimal 1'),
});

// =============================================================
// List Permintaan Schema -- GET /api/v1/permintaan (query params)
// =============================================================

/**
 * Validasi query list permintaan (STAFF + ADMIN di route layer).
 *
 *   page   -> default 1, max pagination L9
 *   limit  -> default 10, max 50
 *   search -> optional; kode permintaan + nama peminta (ADMIN); staff scope sendiri
 *   status -> optional filter status_admin
 *
 * STAFF: service layer paksa pemintaId = req.user.id (abaikan query peminta).
 * Sort: createdAt DESC.
 */
export const listPermintaanSchema = z.object({
  page: z.coerce
    .number({ message: 'page harus angka' })
    .int('page harus bilangan bulat')
    .min(1, 'page minimal 1')
    .default(LIST_PERMINTAAN_DEFAULT_PAGE),

  limit: z.coerce
    .number({ message: 'limit harus angka' })
    .int('limit harus bilangan bulat')
    .min(1, 'limit minimal 1')
    .max(
      LIST_PERMINTAAN_MAX_LIMIT,
      `limit maksimal ${LIST_PERMINTAAN_MAX_LIMIT}`,
    )
    .default(LIST_PERMINTAAN_DEFAULT_LIMIT),

  search: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value)),

  status: z
    .enum(STATUS_ADMIN_VALUES, {
      message:
        'status harus salah satu dari: MENUNGGU_ADMIN, DISETUJUI_ADMIN, DITOLAK_ADMIN, SELESAI',
    })
    .optional(),
});

// =============================================================
// Reject Permintaan Schema -- POST /api/v1/permintaan/:id/reject (body)
// =============================================================

/**
 * Validasi body reject permintaan (ADMIN only, wajib lock + catatan L5).
 */
export const rejectPermintaanSchema = z.object({
  catatanAdmin: z
    .string({ message: 'catatanAdmin wajib diisi' })
    .trim()
    .min(5, 'catatanAdmin minimal 5 karakter')
    .max(500, 'catatanAdmin maksimal 500 karakter'),
});

// =============================================================
// Create Permintaan Schema -- POST /api/v1/permintaan (body)
// =============================================================

/**
 * Validasi body create permintaan (STAFF only di route layer).
 *
 * Rules locked:
 *   - minimal 1 item, maksimal PERMINTAAN_MAX_ITEMS
 *   - barangId tidak boleh duplikat dalam satu permintaan (L6)
 */
export const createPermintaanSchema = z
  .object({
    items: z
      .array(permintaanItemLineSchema, { message: 'items wajib berupa array' })
      .min(1, 'Minimal 1 item barang')
      .max(
        PERMINTAAN_MAX_ITEMS,
        `Maksimal ${PERMINTAAN_MAX_ITEMS} item per permintaan`,
      ),
  })
  .superRefine((body, ctx) => {
    const seen = new Set();

    for (let i = 0; i < body.items.length; i++) {
      const { barangId } = body.items[i];

      if (seen.has(barangId)) {
        ctx.addIssue({
          code: 'custom',
          message: 'barangId duplikat dalam satu permintaan',
          path: ['items', i, 'barangId'],
        });
      }

      seen.add(barangId);
    }
  });
