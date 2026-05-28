/**
 * src/services/auth.service.js
 *
 * Business logic untuk auth -- register STAFF & login.
 * Controller (auth.controller.js) cuma jadi tukang oper antara HTTP <-> service.
 * Pemisahan ini supaya logic auth bisa dipakai ulang dari mana aja
 * (job background, CLI seed, test) tanpa butuh request/response Express.
 *
 * Konvensi error:
 *   - Validasi input  -> sudah dilakukan Zod di controller, service ASUMSI input bersih.
 *   - Operational error -> throw AppError (ditangkap error-handler.js).
 *   - DB constraint    -> biarkan Prisma error bubble (P2002 dst di-map di error handler).
 */

import prisma from '../config/prisma.js';
import { hashPassword, comparePassword } from '../utils/password.js';
import { signAccessToken, signRefreshToken, verifyRefreshToken } from '../utils/jwt.js';
import { AppError } from '../utils/app-error.js';

// =============================================================
// Internal helpers
// =============================================================

/**
 * Build representasi user yang AMAN dikirim ke client.
 *
 * Pendekatan: WHITELIST eksplisit (bukan blacklist destructure).
 * Alasan: kalau nanti schema tambah field sensitif baru (mis. otpSecret, mfaKey),
 * field itu TIDAK akan tiba-tiba bocor ke response -- karena tidak di-listed di sini.
 * Lebih aman daripada "ambil semua kecuali X, Y, Z".
 *
 * @param {import('@prisma/client').User | null} user
 * @returns {{
 *   id: string, nama: string, email: string, divisi: string,
 *   role: string, statusAkun: string, mustChangePassword: boolean,
 *   createdAt: Date, updatedAt: Date,
 * } | null}
 */
export function toSafeUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    nama: user.nama,
    email: user.email,
    divisi: user.divisi,
    role: user.role,
    statusAkun: user.statusAkun,
    mustChangePassword: user.mustChangePassword,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

// =============================================================
// Public API
// =============================================================

/**
 * Register user STAFF baru.
 *
 * Field role / statusAkun / mustChangePassword HARDCODED di sini -- jangan dari client
 * (anti privilege escalation). Schema Zod sudah strip field extra, tapi safety net
 * tetap dipasang di sini juga.
 *
 * @param {{ nama: string, email: string, password: string, divisi: string }} data
 * @returns {Promise<Omit<import('@prisma/client').User, 'passwordHash' | 'resetPasswordToken' | 'resetPasswordExpires'>>}
 * @throws Bubble Prisma P2002 (email duplicate) -> error handler map ke 409.
 */
export async function registerStaff(data) {
  const { nama, email, password, divisi } = data;

  // 1. Hash password (bcrypt async, ~60ms di cost 10).
  const passwordHash = await hashPassword(password);

  // 2. Insert ke DB. Email unique constraint -> Prisma throw P2002 kalau duplicate.
  const user = await prisma.user.create({
    data: {
      nama,
      email,
      divisi,
      passwordHash,
      role: 'STAFF',
      statusAkun: 'BELUM_VERIFIKASI',
      mustChangePassword: false,
    },
  });

  // 3. Return safe -- tanpa passwordHash & field reset.
  return toSafeUser(user);
}

/**
 * Login: cek kredensial -> cek status akun -> terbitkan access + refresh token.
 *
 * @param {{ email: string, password: string }} data
 * @returns {Promise<{
 *   user: Omit<import('@prisma/client').User, 'passwordHash' | 'resetPasswordToken' | 'resetPasswordExpires'>,
 *   tokens: { accessToken: string, refreshToken: string }
 * }>}
 *
 * @throws {AppError} 401 INVALID_CREDENTIALS -- email tidak ada / password salah (pesan sama, anti-enumeration).
 * @throws {AppError} 403 ACCOUNT_NOT_ACTIVE -- statusAkun bukan AKTIF.
 */
export async function login(data) {
  const { email, password } = data;

  // 1. Cari user by email (case sudah dinormalisasi lowercase oleh Zod).
  const user = await prisma.user.findUnique({ where: { email } });

  // 2. Email tidak ditemukan -> 401 generic.
  //    Pesan IDENTIK dengan langkah 4 supaya attacker tidak bisa bedakan
  //    "email valid tapi password salah" vs "email tidak terdaftar".
  if (!user) {
    throw new AppError('INVALID_CREDENTIALS', 'Email atau password salah', 401);
  }

  // 3. Compare password (bcrypt async, constant-time).
  const passwordOk = await comparePassword(password, user.passwordHash);

  // 4. Password salah -> 401 generic (pesan sama dengan langkah 2).
  if (!passwordOk) {
    throw new AppError('INVALID_CREDENTIALS', 'Email atau password salah', 401);
  }

  // 5. Cek status akun.
  //    Code & message SAMA dengan middleware require-active-account.js (sinkron):
  //      - BELUM_VERIFIKASI -> 403 ACCOUNT_NOT_ACTIVE
  //      - DITOLAK          -> 403 ACCOUNT_REJECTED
  //    Frontend bisa pakai code yang sama di kedua flow (login & request protected).
  if (user.statusAkun !== 'AKTIF') {
    switch (user.statusAkun) {
      case 'BELUM_VERIFIKASI':
        throw new AppError('ACCOUNT_NOT_ACTIVE', 'Akun belum diverifikasi admin', 403);
      case 'DITOLAK':
        throw new AppError('ACCOUNT_REJECTED', 'Akun ditolak admin', 403);
      default:
        throw new AppError('ACCOUNT_NOT_ACTIVE', 'Akun tidak aktif', 403);
    }
  }

  // 6. Sign tokens. Payload minimal: { sub, role } -- detail user fetch dari DB di middleware.
  const tokenPayload = { sub: user.id, role: user.role };
  const accessToken = signAccessToken(tokenPayload);
  const refreshToken = signRefreshToken(tokenPayload);

  // 7. Return user safe + token bundle.
  return {
    user: toSafeUser(user),
    tokens: { accessToken, refreshToken },
  };
}

/**
 * Refresh access token dari refresh token JWT yang valid (stateless).
 *
 * Flow locked Step 2.4:
 *   1. Verify refresh token (signature + expiry + issuer)
 *   2. Re-fetch user dari DB by decoded.sub (data fresh, mirror authenticate)
 *   3. Cek statusAkun === AKTIF (mirror policy login -- mustChangePassword tidak dicek)
 *   4. Terbitkan access token baru saja (TANPA rotation refresh token)
 *
 * @param {string} refreshToken - JWT refresh dari client
 * @returns {Promise<{ accessToken: string }>}
 *
 * @throws {jwt.TokenExpiredError | jwt.JsonWebTokenError} -> error-handler -> 401
 * @throws {AppError} 401 USER_NOT_FOUND -- user pada token sudah dihapus
 * @throws {AppError} 403 ACCOUNT_NOT_ACTIVE / ACCOUNT_REJECTED -- status non-AKTIF
 */
export async function refreshAccessToken(refreshToken) {
  // 1. Verify refresh token. JWT error sengaja di-bubble ke error-handler.
  const decoded = verifyRefreshToken(refreshToken);

  // 2. Re-fetch user fresh dari DB (role/status bisa berubah sejak token diterbitkan).
  const user = await prisma.user.findUnique({ where: { id: decoded.sub } });
  if (!user) {
    throw new AppError('USER_NOT_FOUND', 'User pada token tidak ditemukan', 401);
  }

  // 3. Mirror policy login: hanya user AKTIF boleh refresh.
  //    mustChangePassword=true tetap OK -- user perlu access untuk /me, /change-password, /logout.
  if (user.statusAkun !== 'AKTIF') {
    switch (user.statusAkun) {
      case 'BELUM_VERIFIKASI':
        throw new AppError('ACCOUNT_NOT_ACTIVE', 'Akun belum diverifikasi admin', 403);
      case 'DITOLAK':
        throw new AppError('ACCOUNT_REJECTED', 'Akun ditolak admin', 403);
      default:
        throw new AppError('ACCOUNT_NOT_ACTIVE', 'Akun tidak aktif', 403);
    }
  }

  // 4. Terbitkan access token baru. Refresh token lama tetap valid sampai expiry (stateless).
  const accessToken = signAccessToken({ sub: user.id, role: user.role });

  return { accessToken };
}

/**
 * Ganti password user yang sedang login.
 *
 * Behavior locked:
 *   - currentPassword salah  -> 401 INVALID_CREDENTIALS
 *   - newPassword === currentPassword -> 422 PASSWORD_SAME_AS_OLD
 *   - sukses                 -> update passwordHash + set mustChangePassword=false
 *                                tidak return token baru (user login ulang)
 *
 * @param {string} userId - id dari req.user.id (sudah authenticated)
 * @param {{ currentPassword: string, newPassword: string }} payload
 * @returns {Promise<void>}
 *
 * @throws {AppError} 401 INVALID_CREDENTIALS
 * @throws {AppError} 404 USER_NOT_FOUND (defensive -- seharusnya tidak terjadi
 *                    karena authenticate sudah verify user exist)
 * @throws {AppError} 422 PASSWORD_SAME_AS_OLD
 */
export async function changePassword(userId, payload) {
  const { currentPassword, newPassword } = payload;

  // 1. Fetch user dari DB (dapat passwordHash terbaru).
  //    Tidak pakai req.user karena req.user tidak punya passwordHash.
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) {
    throw new AppError('USER_NOT_FOUND', 'User tidak ditemukan', 404);
  }

  // 2. Verifikasi currentPassword.
  //    Code = INVALID_CREDENTIALS (sama dengan login -> frontend mapping konsisten).
  //    Message kontekstual: di sini tidak ada email, jadi pesan login generic tidak cocok.
  const currentOk = await comparePassword(currentPassword, user.passwordHash);
  if (!currentOk) {
    throw new AppError('INVALID_CREDENTIALS', 'Password saat ini salah', 401);
  }

  // 3. Cek newPassword berbeda dari currentPassword.
  //    Plaintext compare cukup -- karena langkah 2 sudah verify currentPassword string benar.
  //    Tidak perlu bcrypt compare lagi (lebih lambat, hasilnya sama).
  if (currentPassword === newPassword) {
    throw new AppError(
      'PASSWORD_SAME_AS_OLD',
      'Password baru tidak boleh sama dengan password saat ini',
      422,
    );
  }

  // 4. Hash newPassword + update DB dalam 1 query.
  //    mustChangePassword di-reset ke false (kalau sebelumnya true).
  const newHash = await hashPassword(newPassword);
  await prisma.user.update({
    where: { id: userId },
    data: {
      passwordHash: newHash,
      mustChangePassword: false,
    },
  });
}

/**
 * Logout user (stateless JWT -- no-op di server).
 *
 * Behavior locked Step 2.4:
 *   - Server TIDAK revoke / blacklist access maupun refresh token.
 *   - Client wajib hapus token dari memory/localStorage setelah response 200.
 *   - Refresh token tetap valid sampai expiry (7d) -- expected untuk stateless JWT.
 *
 * @returns {Promise<Record<string, never>>} Object kosong (placeholder untuk future DB revoke).
 */
export async function logout() {
  return {};
}
