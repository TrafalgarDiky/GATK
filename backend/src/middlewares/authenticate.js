/**
 * src/middlewares/authenticate.js
 *
 * Middleware untuk endpoint PROTECTED.
 * Jawab pertanyaan: "siapa user yang ngirim request ini?"
 *
 * Tidak jawab "boleh apa" (RBAC) -- itu tugas authorize.js.
 * Tidak cek statusAkun AKTIF -- itu tugas requireActiveAccount.js.
 *
 * Flow:
 *   1. Baca header Authorization
 *   2. Parse format "Bearer <token>"
 *   3. Verify access token (signature + expiry + issuer)
 *   4. Fetch user dari DB by token.sub (data fresh, bukan stale token)
 *   5. Set req.user (whitelist field, tanpa passwordHash)
 *   6. next()
 *
 * Kalau gagal di langkah manapun -> throw AppError (atau JwtError bubble) -> 401.
 *
 * Dipakai di routes seperti:
 *   router.get('/me', authenticate, requireActiveAccount, controller.me)
 */

import prisma from '../config/prisma.js';
import { verifyAccessToken } from '../utils/jwt.js';
import { AppError } from '../utils/app-error.js';
import { asyncHandler } from '../utils/async-handler.js';

/**
 * @typedef {Object} AuthUser
 * @property {string} id
 * @property {string} nama
 * @property {string} email
 * @property {string} divisi
 * @property {'STAFF'|'ADMIN'|'PETUGAS'} role
 * @property {'BELUM_VERIFIKASI'|'AKTIF'|'DITOLAK'} statusAkun
 * @property {boolean} mustChangePassword
 */

/**
 * Express middleware. Pakai asyncHandler supaya throw async bubble ke errorHandler.
 *
 * Setelah middleware ini sukses, `req.user` tersedia dengan tipe AuthUser.
 */
export const authenticate = asyncHandler(async (req, _res, next) => {
  // [1] Ambil header.
  // Express otomatis lowercase semua header name.
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    throw new AppError('MISSING_TOKEN', 'Authorization header wajib', 401);
  }

  // [2] Parse format "Bearer <token>".
  // Pakai split-join (bukan slice(7)) supaya tolerant terhadap whitespace ekstra.
  // Scheme di-lowercase: RFC 6750 bilang scheme name case-insensitive.
  const [scheme, ...rest] = authHeader.split(' ');
  const token = rest.join(' ').trim();

  if (scheme?.toLowerCase() !== 'bearer' || !token) {
    throw new AppError('MISSING_TOKEN', "Format harus 'Bearer <token>'", 401);
  }

  // [3] Verify access token.
  //   - JsonWebTokenError  -> errorHandler -> 401 INVALID_TOKEN
  //   - TokenExpiredError  -> errorHandler -> 401 TOKEN_EXPIRED
  //   - Issuer salah       -> JsonWebTokenError (sama)
  const decoded = verifyAccessToken(token);

  // [4] Fetch user fresh dari DB.
  // Kenapa tidak trust isi token saja? Karena data bisa stale:
  //   - role berubah, akun di-suspend, password baru di-set, dll.
  // Token cuma "ID card" -- kita tetap re-look-up di DB tiap request.
  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
  });

  if (!user) {
    // Token valid (signature OK + belum expired) tapi user sudah dihapus.
    // Frontend harus treat ini sebagai forced logout.
    throw new AppError('USER_NOT_FOUND', 'User pada token tidak ditemukan', 401);
  }

  // [5] Set req.user -- whitelist eksplisit. JANGAN passwordHash / token reset.
  req.user = {
    id: user.id,
    nama: user.nama,
    email: user.email,
    divisi: user.divisi,
    role: user.role,
    statusAkun: user.statusAkun,
    mustChangePassword: user.mustChangePassword,
  };

  // [6] Lanjut ke middleware berikut (authorize / requireActiveAccount / controller).
  next();
});
