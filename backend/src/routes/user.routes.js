/**
 * src/routes/user.routes.js
 *
 * Router manajemen user (Phase 3.2).
 * Di-mount di `/api/v1/users` lewat routes/index.js.
 *
 * Middleware chain (semua endpoint ADMIN only):
 *   authenticate -> requireActiveAccount -> requirePasswordFresh -> authorize(ADMIN)
 */

import { Router } from 'express';

import { listUsers, getUserById, verifyUser, rejectUser, deactivateUser, createUser, updateUser, deleteUser, resetUserPassword } from '../controllers/user.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { requireActiveAccount } from '../middlewares/require-active-account.js';
import { requirePasswordFresh } from '../middlewares/require-password-fresh.js';
import { authorize } from '../middlewares/authorize.js';

const router = Router();

const userAdminChain = [
  authenticate,
  requireActiveAccount,
  requirePasswordFresh,
  authorize('ADMIN'),
];

router.get('/', ...userAdminChain, listUsers);
router.post('/', ...userAdminChain, createUser);
router.post('/:id/verify', ...userAdminChain, verifyUser);
router.post('/:id/reject', ...userAdminChain, rejectUser);
router.post('/:id/deactivate', ...userAdminChain, deactivateUser);
router.post('/:id/reset-password', ...userAdminChain, resetUserPassword);
router.patch('/:id', ...userAdminChain, updateUser);
router.delete('/:id', ...userAdminChain, deleteUser);
router.get('/:id', ...userAdminChain, getUserById);

export default router;
