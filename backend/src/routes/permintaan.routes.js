/**
 * src/routes/permintaan.routes.js
 *
 * Router workflow permintaan (Phase 4).
 * Di-mount di `/api/v1/permintaan` lewat routes/index.js.
 *
 * Middleware chain create (STAFF only):
 *   authenticate -> requireActiveAccount -> requirePasswordFresh -> authorize(STAFF)
 */

import { Router } from 'express';

import {
  createPermintaan,
  listPermintaan,
  getPermintaanById,
  cancelPermintaan,
  lockPermintaan,
  unlockPermintaan,
  approvePermintaan,
  rejectPermintaan,
} from '../controllers/permintaan.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';
import { requirePasswordFresh } from '../middlewares/require-password-fresh.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

const permintaanReadChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('STAFF', 'ADMIN'),
];

const permintaanStaffChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('STAFF'),
];

const permintaanAdminChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('ADMIN'),
];

router.get('/', ...permintaanReadChain, listPermintaan);
router.post('/:id/cancel', ...permintaanStaffChain, cancelPermintaan);
router.post('/:id/lock', ...permintaanAdminChain, lockPermintaan);
router.delete('/:id/lock', ...permintaanAdminChain, unlockPermintaan);
router.post('/:id/approve', ...permintaanAdminChain, approvePermintaan);
router.post('/:id/reject', ...permintaanAdminChain, rejectPermintaan);
router.get('/:id', ...permintaanReadChain, getPermintaanById);
router.post('/', ...permintaanStaffChain, createPermintaan);

export default router;
