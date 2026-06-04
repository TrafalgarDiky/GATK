/**
 * src/validators/user.schema.js
 *
 * Zod schema untuk validasi input endpoint user (Phase 3.2).
 * Dipakai di controllers/user.controller.js lewat:
 *   const query = listUsersSchema.parse(req.query);
 *
 * Query string dari Express selalu string — pakai z.coerce untuk page/limit.
 */

import { z } from 'zod';

import { DIVISI_VALUES } from './auth.schema.js';

// =============================================================
// Constants -- single source of truth
// =============================================================

export const LIST_USERS_DEFAULT_PAGE = 1;
export const LIST_USERS_DEFAULT_LIMIT = 10;
export const LIST_USERS_MAX_LIMIT = 50;

const ROLE_VALUES = ['STAFF', 'ADMIN', 'PETUGAS'];
const CREATE_ROLE_VALUES = ['STAFF', 'PETUGAS'];
const STATUS_AKUN_VALUES = ['BELUM_VERIFIKASI', 'AKTIF', 'DITOLAK'];

// =============================================================
// List Users Schema -- GET /api/v1/users (query params)
// =============================================================

/**
 * Validasi query list user (ADMIN only di route layer).
 *
 *   page       -> default 1, min 1
 *   limit      -> default 10, max 50
 *   search     -> optional, trim; kosong di-normalize ke undefined (nama + email)
 *   role       -> optional filter STAFF | ADMIN | PETUGAS
 *   statusAkun -> optional filter BELUM_VERIFIKASI | AKTIF | DITOLAK
 *
 * Sort di service layer: createdAt DESC.
 */
export const listUsersSchema = z.object({
  page: z.coerce
    .number({ message: 'page harus angka' })
    .int('page harus bilangan bulat')
    .min(1, 'page minimal 1')
    .default(LIST_USERS_DEFAULT_PAGE),

  limit: z.coerce
    .number({ message: 'limit harus angka' })
    .int('limit harus bilangan bulat')
    .min(1, 'limit minimal 1')
    .max(LIST_USERS_MAX_LIMIT, `limit maksimal ${LIST_USERS_MAX_LIMIT}`)
    .default(LIST_USERS_DEFAULT_LIMIT),

  search: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value)),

  role: z
    .enum(ROLE_VALUES, {
      message: 'role harus salah satu dari: STAFF, ADMIN, PETUGAS',
    })
    .optional(),

  statusAkun: z
    .enum(STATUS_AKUN_VALUES, {
      message: 'statusAkun harus salah satu dari: BELUM_VERIFIKASI, AKTIF, DITOLAK',
    })
    .optional(),
});

// =============================================================
// Create User Schema -- POST /api/v1/users (body)
// =============================================================

/**
 * Validasi body admin create user (ADMIN only di route layer).
 *
 * Field yang DITERIMA: nama, email, divisi, role
 * Role ALLOWED: STAFF | PETUGAS (ADMIN forbidden di enum).
 * statusAkun / password / mustChangePassword di-set di service layer.
 */
export const createUserSchema = z.object({
  nama: z
    .string({ message: 'Nama wajib diisi' })
    .trim()
    .min(3, 'Nama minimal 3 karakter')
    .max(100, 'Nama maksimal 100 karakter'),

  email: z
    .string({ message: 'Email wajib diisi' })
    .trim()
    .toLowerCase()
    .email('Format email tidak valid')
    .max(254, 'Email terlalu panjang'),

  divisi: z.enum(DIVISI_VALUES, {
    message: 'Divisi harus salah satu dari: HR, Finance, GA, IT, Marketing, Accounting, Legal, Lainnya',
  }),

  role: z.enum(CREATE_ROLE_VALUES, {
    message: 'Role harus STAFF atau PETUGAS',
  }),
});

// =============================================================
// Update User Schema -- PATCH /api/v1/users/:id (body)
// =============================================================

/**
 * Validasi body update user (partial update, ADMIN only di route layer).
 *
 * Allowed fields ONLY: nama, divisi, role.
 * email / statusAkun / password / mustChangePassword di-strip oleh Zod (immutable).
 * Minimal 1 allowed field wajib ada.
 */
export const updateUserSchema = z
  .object({
    nama: z
      .string()
      .trim()
      .min(3, 'Nama minimal 3 karakter')
      .max(100, 'Nama maksimal 100 karakter')
      .optional(),

    divisi: z
      .enum(DIVISI_VALUES, {
        message: 'Divisi harus salah satu dari: HR, Finance, GA, IT, Marketing, Accounting, Legal, Lainnya',
      })
      .optional(),

    role: z
      .enum(ROLE_VALUES, {
        message: 'role harus salah satu dari: STAFF, ADMIN, PETUGAS',
      })
      .optional(),
  })
  .refine(
    (data) => data.nama !== undefined || data.divisi !== undefined || data.role !== undefined,
    { message: 'Minimal satu field wajib diisi untuk update' },
  );
