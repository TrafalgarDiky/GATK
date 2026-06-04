/**
 * src/validators/auth.schema.js
 *
 * Zod schema untuk validasi input endpoint auth.
 * Dipakai di controllers/auth.controller.js (Step 2.1.3) lewat:
 *   const data = registerSchema.parse(req.body);
 *
 * Kalau gagal, Zod throw ZodError -> ditangkap error-handler.js (Step 2.0.4)
 * -> response 422 VALIDATION_ERROR dengan list field error di `details`.
 *
 * Catatan transform:
 *   - .trim() dan .toLowerCase() = TRANSFORM, hasilnya overwrite input.
 *   - Jalankan sebelum .email() supaya email "  ADMIN@X.COM" -> "admin@x.com"
 *     lalu baru divalidasi format-nya.
 */

import { z } from 'zod';

// =============================================================
// Constants -- single source of truth
// =============================================================

/**
 * Daftar divisi yang diakui sistem.
 * Kalau nanti pindah ke master data di DB, ubah di sini saja.
 * Dipakai juga di service layer / komponen lain via import.
 */
export const DIVISI_VALUES = ['HR', 'Finance', 'GA', 'IT', 'Marketing', 'Accounting', 'Legal', 'Lainnya'];

// =============================================================
// Register Schema -- POST /api/v1/auth/register
// =============================================================

/**
 * Validasi body register.
 *
 * Field yang DITERIMA dari client:
 *   - nama, email, password, divisi
 *
 * Field yang TIDAK boleh dari client (privilege escalation guard):
 *   - role          -> selalu STAFF di service
 *   - statusAkun    -> selalu BELUM_VERIFIKASI di service
 *   - mustChangePassword -> selalu false
 *
 * Kalau client kirim field extra, Zod default-nya DROP silently (strip mode).
 * Jadi aman.
 */
export const registerSchema = z.object({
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

  // Password rules: 8-72 char, wajib huruf + angka. Special character opsional.
  // 72 = batas bcrypt (byte ke-73+ di-ignore di hash -> silent truncation risk).
  password: z
    .string({ message: 'Password wajib diisi' })
    .min(8, 'Password minimal 8 karakter')
    .max(72, 'Password maksimal 72 karakter (batas bcrypt)')
    .regex(/[a-zA-Z]/, 'Password harus mengandung huruf')
    .regex(/[0-9]/, 'Password harus mengandung angka'),

  divisi: z.enum(DIVISI_VALUES, {
    message: 'Divisi harus salah satu dari: HR, Finance, GA, IT',
  }),
});

// =============================================================
// Login Schema -- POST /api/v1/auth/login
// =============================================================

/**
 * Validasi body login.
 *
 * Catatan password rule di login = minimal length 1 (tidak boleh kosong).
 * Tidak boleh strict 8+ huruf+angka karena:
 *   1. Itu rule SAAT MENETAPKAN password baru (register / change-password).
 *   2. Kalau password lama legacy < 8 char (mis. import dari sistem lain),
 *      validasi strict bakal block user login padahal hashnya valid.
 */
export const loginSchema = z.object({
  email: z
    .string({ message: 'Email wajib diisi' })
    .trim()
    .toLowerCase()
    .email('Format email tidak valid'),

  password: z
    .string({ message: 'Password wajib diisi' })
    .min(1, 'Password wajib diisi'),
});

// =============================================================
// Change Password Schema -- POST /api/v1/auth/change-password
// =============================================================

/**
 * Validasi body change-password.
 *
 * - currentPassword cukup .min(1) (sama dengan login) -- aturan strict berlaku
 *   saat MENETAPKAN password baru, bukan saat verifikasi password lama.
 * - newPassword pakai rule yang sama persis dengan register password.
 * - Cek "newPassword !== currentPassword" TIDAK di Zod, melainkan di service,
 *   supaya error code-nya domain-specific (PASSWORD_SAME_AS_OLD), bukan generic
 *   VALIDATION_ERROR.
 */
export const changePasswordSchema = z.object({
  currentPassword: z
    .string({ message: 'Password saat ini wajib diisi' })
    .min(1, 'Password saat ini wajib diisi'),

  newPassword: z
    .string({ message: 'Password baru wajib diisi' })
    .min(8, 'Password baru minimal 8 karakter')
    .max(72, 'Password baru maksimal 72 karakter (batas bcrypt)')
    .regex(/[a-zA-Z]/, 'Password baru harus mengandung huruf')
    .regex(/[0-9]/, 'Password baru harus mengandung angka'),
});

// =============================================================
// Refresh Schema -- POST /api/v1/auth/refresh
// =============================================================

/**
 * Validasi body refresh token.
 *
 * - refreshToken cukup .min(1) -- format JWT divalidasi di service (verifyRefreshToken).
 * - Tidak pakai regex panjang JWT di Zod karena itu concern signature/expiry, bukan shape input.
 */
export const refreshSchema = z.object({
  refreshToken: z
    .string({ message: 'Refresh token wajib diisi' })
    .min(1, 'Refresh token wajib diisi'),
});
