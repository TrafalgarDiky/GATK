/**
 * src/routes/auth.routes.js
 *
 * Router untuk endpoint auth. Mix publik (register/login) + protected (me, change-password).
 * Di-mount di `/api/v1/auth` lewat routes/index.js.
 *
 * Final URL:
 *   POST /api/v1/auth/register         -> register STAFF baru (publik)
 *   POST /api/v1/auth/login            -> login -> token bundle (publik)
 *   POST /api/v1/auth/refresh          -> tukar refresh -> access baru (publik)
 *   GET  /api/v1/auth/me               -> profil user saat ini (authenticate only)
 *   POST /api/v1/auth/change-password  -> ganti password (authenticate + active)
 *   POST /api/v1/auth/logout           -> logout stateless (authenticate only)
 */

import { Router } from 'express';

import {
  register,
  login,
  refresh,
  getMe,
  changePassword,
  logout,
} from '../controllers/auth.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';

const router = Router();

// ----- Publik -----
router.post('/register', register);
router.post('/login', login);
router.post('/refresh', refresh);

// ----- Protected (butuh access token) -----
// /me sengaja TIDAK pakai requireActiveAccount -- user dengan status non-AKTIF
// atau mustChangePassword tetap bisa lihat profilnya (UX bantu user paham status).
router.get('/me', authenticate, getMe);

// /logout authenticate-only -- whitelist mustChangePassword (sama /me).
router.post('/logout', authenticate, logout);

// /change-password butuh requireActiveAccount -- user BELUM_VERIFIKASI/DITOLAK
// tidak boleh ganti password. Ganti password = privilege akun aktif.
router.post('/change-password', authenticate, requireActiveAccount, changePassword);

export default router;
