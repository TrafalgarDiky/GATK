/**
 * src/validators/stok.schema.js
 *
 * Zod schema untuk validasi input endpoint stok (Phase 3.3).
 * Dipakai di controllers/stok.controller.js lewat:
 *   const body = stokMasukSchema.parse(req.body);
 *
 * Semua perubahan stok setelah barang dibuat hanya lewat /stok/* (locked).
 */

import { z } from 'zod';

// =============================================================
// Constants -- single source of truth
// =============================================================

export const LIST_STOK_LOG_DEFAULT_PAGE = 1;
export const LIST_STOK_LOG_DEFAULT_LIMIT = 10;
export const LIST_STOK_LOG_MAX_LIMIT = 100;

export const LIST_STOK_MASUK_DEFAULT_PAGE = 1;
export const LIST_STOK_MASUK_DEFAULT_LIMIT = 10;
export const LIST_STOK_MASUK_MAX_LIMIT = 100;

const JENIS_LOG_STOK_VALUES = ['RESTOCK', 'PENYESUAIAN', 'PERMINTAAN_DISETUJUI'];

export const SUMBER_STOK_MASUK_VALUES = ['PEMBELIAN', 'TRANSFER ANTAR CABANG', 'LAINNYA'];

// =============================================================
// Restock Schema -- POST /api/v1/stok/masuk (body)
// =============================================================

/**
 * Validasi body restock / stok masuk (ADMIN only di route layer).
 *
 * Normalization:
 *   - barangId, sumber -> trim
 *   - tanggal -> coerce ke Date (ISO string dari JSON body)
 *   - jumlahMasuk -> harus integer > 0
 */
export const stokMasukSchema = z.object({
  barangId: z
    .string({ message: 'barangId wajib diisi' })
    .trim()
    .min(1, 'barangId wajib diisi'),

  jumlahMasuk: z.coerce
    .number({ message: 'jumlahMasuk harus angka' })
    .int('jumlahMasuk harus bilangan bulat')
    .min(1, 'jumlahMasuk minimal 1'),

  sumber: z.enum(SUMBER_STOK_MASUK_VALUES, {
    message: `sumber harus salah satu dari: ${SUMBER_STOK_MASUK_VALUES.join(', ')}`,
  }),

  tanggal: z.coerce.date({ message: 'tanggal harus format tanggal valid' }),
});

// =============================================================
// Penyesuaian Schema -- POST /api/v1/stok/penyesuaian (body)
// =============================================================

/**
 * Validasi body penyesuaian stok manual (ADMIN only di route layer).
 *
 * Normalization:
 *   - barangId, keterangan -> trim
 *   - perubahan -> signed integer, tidak boleh 0 (+ tambah, - kurang)
 */
export const stokPenyesuaianSchema = z.object({
  barangId: z
    .string({ message: 'barangId wajib diisi' })
    .trim()
    .min(1, 'barangId wajib diisi'),

  perubahan: z.coerce
    .number({ message: 'perubahan harus angka' })
    .int('perubahan harus bilangan bulat')
    .refine((value) => value !== 0, { message: 'perubahan tidak boleh 0' }),

  keterangan: z
    .string({ message: 'keterangan wajib diisi' })
    .trim()
    .min(1, 'keterangan wajib diisi')
    .max(500, 'keterangan maksimal 500 karakter'),
});

// =============================================================
// List Log Stok Schema -- GET /api/v1/stok/log (query params)
// =============================================================

/**
 * Validasi query list log stok (ADMIN only di route layer).
 *
 *   page     -> default 1, min 1
 *   limit    -> default 10, max 100
 *   barangId -> optional filter per barang
 *   jenis    -> optional RESTOCK | PENYESUAIAN | PERMINTAAN_DISETUJUI
 *   from/to  -> optional range createdAt (ISO date/datetime)
 *
 * Sort di service layer: createdAt DESC.
 */
export const listStokLogSchema = z
  .object({
    page: z.coerce
      .number({ message: 'page harus angka' })
      .int('page harus bilangan bulat')
      .min(1, 'page minimal 1')
      .default(LIST_STOK_LOG_DEFAULT_PAGE),

    limit: z.coerce
      .number({ message: 'limit harus angka' })
      .int('limit harus bilangan bulat')
      .min(1, 'limit minimal 1')
      .max(LIST_STOK_LOG_MAX_LIMIT, `limit maksimal ${LIST_STOK_LOG_MAX_LIMIT}`)
      .default(LIST_STOK_LOG_DEFAULT_LIMIT),

    search: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value === '' ? undefined : value)),

    barangId: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value === '' ? undefined : value)),

    jenis: z
      .enum(JENIS_LOG_STOK_VALUES, {
        message: 'jenis harus salah satu dari: RESTOCK, PENYESUAIAN, PERMINTAAN_DISETUJUI',
      })
      .optional(),

    from: z.coerce.date({ message: 'from harus format tanggal valid' }).optional(),

    to: z.coerce.date({ message: 'to harus format tanggal valid' }).optional(),
  })
  .refine((data) => !(data.from && data.to && data.from > data.to), {
    message: 'from tidak boleh lebih besar dari to',
  });

// =============================================================
// List Stok Masuk Schema -- GET /api/v1/stok/masuk (query params)
// =============================================================

/**
 * Validasi query list riwayat restock / stok masuk (ADMIN only di route layer).
 *
 *   page     -> default 1, min 1
 *   limit    -> default 10, max 100
 *   barangId -> optional filter per barang
 *   from/to  -> optional range tanggal barang masuk (ISO date/datetime)
 *
 * Sort di service layer: tanggal DESC, createdAt DESC.
 */
export const listStokMasukSchema = z
  .object({
    page: z.coerce
      .number({ message: 'page harus angka' })
      .int('page harus bilangan bulat')
      .min(1, 'page minimal 1')
      .default(LIST_STOK_MASUK_DEFAULT_PAGE),

    limit: z.coerce
      .number({ message: 'limit harus angka' })
      .int('limit harus bilangan bulat')
      .min(1, 'limit minimal 1')
      .max(LIST_STOK_MASUK_MAX_LIMIT, `limit maksimal ${LIST_STOK_MASUK_MAX_LIMIT}`)
      .default(LIST_STOK_MASUK_DEFAULT_LIMIT),

    barangId: z
      .string()
      .trim()
      .optional()
      .transform((value) => (value === '' ? undefined : value)),

    from: z.coerce.date({ message: 'from harus format tanggal valid' }).optional(),

    to: z.coerce.date({ message: 'to harus format tanggal valid' }).optional(),
  })
  .refine((data) => !(data.from && data.to && data.from > data.to), {
    message: 'from tidak boleh lebih besar dari to',
  });
