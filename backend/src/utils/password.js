/**
 * src/utils/password.js
 *
 * Password hashing utility menggunakan bcrypt.
 * Modul ini dipakai oleh:
 *   - prisma/seed.js          (Step 1.3.3 - seed initial users)
 *   - Phase 2 - Auth          (register, login, change-password) -- next phase
 *
 * Kenapa async (bukan sync)?
 *   - bcrypt.hashSync / compareSync MEMBLOKIR event loop selama ~60ms (cost 10).
 *   - Versi async (bcrypt.hash / bcrypt.compare) pakai libuv thread pool ->
 *     non-blocking, request lain tetap dilayani.
 *   - Best practice REST API: SELALU pakai async untuk bcrypt.
 */

import bcrypt from 'bcrypt';

/**
 * Cost factor (salt rounds) bcrypt.
 *
 * 10 = 2^10 = 1024 iterasi (~60ms per hash di hardware modern).
 * Sesuai OWASP minimum 2025. Mau upgrade ke 12 nanti? Ubah angka di sini SEKALI.
 * Hash lama tetap valid karena bcrypt simpan cost di prefix string ($2b$10$...).
 */
export const BCRYPT_COST = 10;

/**
 * Hash plaintext password menjadi bcrypt hash.
 *
 * @param {string} plain - Plaintext password (validasi panjang/format di API layer)
 * @returns {Promise<string>} Hash bcrypt format `$2b$10$<22 char salt><31 char hash>` (60 char)
 * @throws {TypeError} jika `plain` bukan string non-empty
 *
 * @example
 *   const hash = await hashPassword('Admin123!');
 *   // hash -> '$2b$10$abc...xyz'  (random tiap kali karena salt berbeda)
 */
export async function hashPassword(plain) {
  if (typeof plain !== 'string' || plain.length === 0) {
    throw new TypeError('hashPassword: argumen "plain" harus string non-empty');
  }
  return bcrypt.hash(plain, BCRYPT_COST);
}

/**
 * Bandingkan plaintext password dengan bcrypt hash dari DB.
 * Constant-time comparison (aman dari timing attack).
 *
 * Return `false` (bukan throw) kalau input invalid, supaya auth flow
 * tetap aman walaupun ada bug di caller.
 *
 * @param {string} plain - Plaintext password dari user (request)
 * @param {string} hash  - Hash bcrypt dari DB (users.password_hash)
 * @returns {Promise<boolean>} `true` kalau password cocok, `false` kalau tidak
 *
 * @example
 *   const ok = await comparePassword(req.body.password, user.passwordHash);
 *   if (!ok) throw new Error('Email atau password salah');
 */
export async function comparePassword(plain, hash) {
  if (typeof plain !== 'string' || typeof hash !== 'string') {
    return false;
  }
  return bcrypt.compare(plain, hash);
}
