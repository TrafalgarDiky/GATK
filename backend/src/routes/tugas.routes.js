/**
 * src/routes/tugas.routes.js
 *
 * Router workflow tugas petugas (Phase 5).
 * Di-mount di `/api/v1/tugas` lewat routes/index.js.
 *
 * Middleware chain PETUGAS:
 *   authenticate -> requireActiveAccount -> requirePasswordFresh -> authorize(PETUGAS)
 */

import { Router } from 'express';

import {
  listAvailableTugas,
  listMyTugas,
  listHistoryTugas,
  listMonitoringTugas,
  getTugasById,
  takeTugas,
  releaseTugas,
  startDeliverTugas,
  completeTugas,
} from '../controllers/tugas.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';
import { requirePasswordFresh } from '../middlewares/require-password-fresh.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

const tugasPetugasChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('PETUGAS'),
];

const tugasAdminChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('ADMIN'),
];

const tugasReadChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('PETUGAS', 'ADMIN'),
];

router.get('/available', ...tugasPetugasChain, listAvailableTugas);
router.get('/me', ...tugasPetugasChain, listMyTugas);
router.get('/history', ...tugasPetugasChain, listHistoryTugas);
router.get('/monitoring', ...tugasAdminChain, listMonitoringTugas);
router.post('/:id/take', ...tugasPetugasChain, takeTugas);
router.post('/:id/release', ...tugasPetugasChain, releaseTugas);
router.post('/:id/start-deliver', ...tugasPetugasChain, startDeliverTugas);
router.post('/:id/complete', ...tugasPetugasChain, completeTugas);
router.get('/:id', ...tugasReadChain, getTugasById);

export default router;
