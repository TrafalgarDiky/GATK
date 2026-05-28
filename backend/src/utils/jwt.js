/**
 * src/utils/jwt.js
 *
 * Utility JWT untuk GATK -- wrapper di atas `jsonwebtoken` v9 dengan default
 * yang sudah aman & konsisten (secret, algorithm, issuer, expiry).
 *
 * Dipakai oleh:
 *   - services/auth.service.js   (login -> sign access + refresh)
 *   - middlewares/authenticate.js (verify access token tiap request)
 *   - controllers/auth.controller.js (refresh endpoint)
 *
 * Filosofi payload MINIMAL:
 *   Token cuma simpan `sub` (user id) + `role`. Data user lain
 *   (email, divisi, statusAkun, dll) di-FETCH dari DB di middleware,
 *   supaya:
 *     - bandwidth kecil
 *     - data tidak stale (role berubah, akun suspended, dll langsung terdeteksi)
 *     - tidak ekspos field sensitive di payload (payload bisa dibaca siapapun)
 *
 * Dua secret terpisah (ACCESS vs REFRESH):
 *   - Kalau salah satu bocor, yang lain tetap aman.
 *   - Bisa rotate access secret tanpa invalidate refresh token user.
 */

import jwt from 'jsonwebtoken';

import { env } from '../config/env.js';

// =============================================================
// Constants
// =============================================================

/**
 * Algoritma yang dipakai sign + verify. Eksplisit supaya tidak terjadi
 * "algorithm confusion attack" (penyerang ganti header alg menjadi 'none').
 * HS256 = HMAC SHA-256, default jsonwebtoken yang paling umum.
 */
const ALGORITHM = 'HS256';

/**
 * Claim `iss` (issuer) untuk identifikasi pihak yang menerbitkan token.
 * Dicek saat verify -- token dari issuer lain akan ditolak.
 */
const ISSUER = 'gatk-api';

// =============================================================
// Internal helpers
// =============================================================

/**
 * Sign generic -- dipakai sign access & refresh.
 *
 * @param {{ sub: string, role: string }} payload - Wajib ada `sub` & `role`.
 * @param {string} secret    - Secret HS256 (access ATAU refresh).
 * @param {string} expiresIn - Format string jsonwebtoken (`'1d'`, `'15m'`, `'7d'`).
 * @returns {string} JWT compact string.
 * @throws {TypeError} kalau payload tidak punya `sub` atau `role` (programmer bug).
 */
function sign(payload, secret, expiresIn) {
  if (typeof payload?.sub !== 'string' || typeof payload?.role !== 'string') {
    throw new TypeError('JWT payload harus berisi sub (string) dan role (string)');
  }

  return jwt.sign(
    // Whitelist field yang masuk ke payload -- jangan lempar object asing.
    { sub: payload.sub, role: payload.role },
    secret,
    {
      algorithm: ALGORITHM,
      expiresIn,
      issuer: ISSUER,
    },
  );
}

/**
 * Verify generic -- dipakai verify access & refresh.
 *
 * @param {string} token - JWT string dari client.
 * @param {string} secret - Secret HS256 (access ATAU refresh, harus match dgn sign).
 * @returns {jwt.JwtPayload} Decoded payload `{ sub, role, iat, exp, iss }`.
 * @throws {jwt.TokenExpiredError} kalau `exp` sudah lewat.
 * @throws {jwt.JsonWebTokenError} kalau signature invalid / format rusak / issuer salah.
 */
function verify(token, secret) {
  // Error dari jwt.verify (TokenExpiredError / JsonWebTokenError) sengaja
  // di-bubble keluar -- ditangkap error-handler.js dan dimapped ke 401.
  return jwt.verify(token, secret, {
    algorithms: [ALGORITHM],
    issuer: ISSUER,
  });
}

// =============================================================
// Public API -- Access Token (umur 1 hari)
// =============================================================

/**
 * Terbitkan access token (umur sesuai env.JWT_ACCESS_EXPIRES, default 1d).
 * Dipakai di setiap request protected (header `Authorization: Bearer ...`).
 *
 * @param {{ sub: string, role: string }} payload
 * @returns {string} JWT access token
 *
 * @example
 *   const access = signAccessToken({ sub: user.id, role: user.role });
 */
export function signAccessToken(payload) {
  return sign(payload, env.JWT_ACCESS_SECRET, env.JWT_ACCESS_EXPIRES);
}

/**
 * Verify access token. Kalau valid, return decoded payload.
 * Kalau invalid / expired -> throw (ditangani error-handler.js -> 401).
 *
 * @param {string} token
 * @returns {jwt.JwtPayload} decoded `{ sub, role, iat, exp, iss }`
 */
export function verifyAccessToken(token) {
  return verify(token, env.JWT_ACCESS_SECRET);
}

// =============================================================
// Public API -- Refresh Token (umur 7 hari)
// =============================================================

/**
 * Terbitkan refresh token (umur sesuai env.JWT_REFRESH_EXPIRES, default 7d).
 * Dipakai HANYA di endpoint POST /auth/refresh untuk tukar access token baru.
 *
 * @param {{ sub: string, role: string }} payload
 * @returns {string} JWT refresh token
 */
export function signRefreshToken(payload) {
  return sign(payload, env.JWT_REFRESH_SECRET, env.JWT_REFRESH_EXPIRES);
}

/**
 * Verify refresh token. Kalau valid, return decoded payload.
 * Kalau invalid / expired -> throw (ditangani error-handler.js -> 401).
 *
 * @param {string} token
 * @returns {jwt.JwtPayload} decoded `{ sub, role, iat, exp, iss }`
 */
export function verifyRefreshToken(token) {
  return verify(token, env.JWT_REFRESH_SECRET);
}
