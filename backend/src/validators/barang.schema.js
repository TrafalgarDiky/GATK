/**
 * src/validators/barang.schema.js
 *
 * Zod schema untuk validasi input endpoint barang (Phase 3.1).
 * Dipakai di controllers/barang.controller.js lewat:
 *   const query = listBarangSchema.parse(req.query);
 *
 * Query string dari Express selalu string — pakai z.coerce untuk page/limit.
 */

import { z } from 'zod';

// =============================================================
// Constants -- single source of truth
// =============================================================

export const LIST_BARANG_DEFAULT_PAGE = 1;
export const LIST_BARANG_DEFAULT_LIMIT = 10;
export const LIST_BARANG_MAX_LIMIT = 200;

// =============================================================
// List Barang Schema -- GET /api/v1/barang (query params)
// =============================================================

/**
 * Validasi query list barang.
 *
 *   page     -> default 1, min 1
 *   limit    -> default 10, max 50
 *   search   -> optional, trim; kosong di-normalize ke undefined
 *   lowStock -> optional; true jika query "true" atau boolean true
 */
export const listBarangSchema = z.object({
  page: z.coerce
    .number({ message: 'page harus angka' })
    .int('page harus bilangan bulat')
    .min(1, 'page minimal 1')
    .default(LIST_BARANG_DEFAULT_PAGE),

  limit: z.coerce
    .number({ message: 'limit harus angka' })
    .int('limit harus bilangan bulat')
    .min(1, 'limit minimal 1')
    .max(LIST_BARANG_MAX_LIMIT, `limit maksimal ${LIST_BARANG_MAX_LIMIT}`)
    .default(LIST_BARANG_DEFAULT_LIMIT),

  search: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value)),

  lowStock: z
    .union([z.boolean(), z.enum(['true', 'false'])])
    .optional()
    .transform((value) => {
      if (value === undefined) return false;
      if (typeof value === 'boolean') return value;
      return value === 'true';
    }),
});

// =============================================================
// Create Barang Schema -- POST /api/v1/barang (body)
// =============================================================

/**
 * Validasi body create barang (ADMIN only di route layer).
 *
 * Normalization:
 *   - kodeBarang -> trim + uppercase
 *   - string fields -> trim
 *   - deskripsi kosong -> undefined (tidak disimpan)
 *   - stok / stokMinimum -> default 0
 */
export const createBarangSchema = z.object({
  kodeBarang: z
    .string({ message: 'Kode barang wajib diisi' })
    .trim()
    .toUpperCase()
    .min(3, 'Kode barang minimal 3 karakter')
    .max(50, 'Kode barang maksimal 50 karakter'),

  namaBarang: z
    .string({ message: 'Nama barang wajib diisi' })
    .trim()
    .min(3, 'Nama barang minimal 3 karakter')
    .max(100, 'Nama barang maksimal 100 karakter'),

  kategori: z
    .string()
    .trim()
    .max(50, 'Kategori maksimal 50 karakter')
    .optional()
    .transform((value) => (value === '' ? undefined : value)),

  deskripsi: z
    .string()
    .trim()
    .max(500, 'Deskripsi maksimal 500 karakter')
    .optional()
    .transform((value) => (value === '' ? undefined : value)),

  satuan: z
    .string({ message: 'Satuan wajib diisi' })
    .trim()
    .min(1, 'Satuan wajib diisi')
    .max(20, 'Satuan maksimal 20 karakter'),

  stok: z.coerce
    .number({ message: 'Stok harus angka' })
    .int('Stok harus bilangan bulat')
    .min(0, 'Stok minimal 0')
    .default(0),

  stokMinimum: z.coerce
    .number({ message: 'Stok minimum harus angka' })
    .int('Stok minimum harus bilangan bulat')
    .min(0, 'Stok minimum minimal 0')
    .default(0),
});

// =============================================================
// Update Barang Schema -- PATCH /api/v1/barang/:id (body)
// =============================================================

/**
 * Validasi body update barang (partial update).
 *
 * Allowed fields ONLY: namaBarang, deskripsi, satuan, stokMinimum.
 * kodeBarang & stok TIDAK boleh diubah lewat PATCH (Phase 3.1 policy).
 * Minimal 1 field wajib ada.
 */
export const updateBarangSchema = z
  .object({
    namaBarang: z
      .string()
      .trim()
      .min(3, 'Nama barang minimal 3 karakter')
      .max(100, 'Nama barang maksimal 100 karakter')
      .optional(),

    kategori: z
      .string()
      .trim()
      .max(50, 'Kategori maksimal 50 karakter')
      .optional()
      .transform((value) => (value === '' ? undefined : value)),

    deskripsi: z
      .string()
      .trim()
      .max(500, 'Deskripsi maksimal 500 karakter')
      .optional()
      .transform((value) => (value === '' ? undefined : value)),

    satuan: z
      .string()
      .trim()
      .min(1, 'Satuan wajib diisi')
      .max(20, 'Satuan maksimal 20 karakter')
      .optional(),

    stokMinimum: z.coerce
      .number({ message: 'Stok minimum harus angka' })
      .int('Stok minimum harus bilangan bulat')
      .min(0, 'Stok minimum minimal 0')
      .optional(),
  })
  .refine(
    (data) =>
      data.namaBarang !== undefined ||
      data.kategori !== undefined ||
      data.deskripsi !== undefined ||
      data.satuan !== undefined ||
      data.stokMinimum !== undefined,
    { message: 'Minimal satu field wajib diisi untuk update' },
  );
