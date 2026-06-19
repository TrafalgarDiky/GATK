/**
 * src/controllers/dashboard.controller.js
 *
 * HTTP layer untuk endpoint /api/v1/dashboard/* (Phase 6).
 */

import { asyncHandler } from '../utils/async-handler.js';
import { sendSuccess } from '../utils/response.js';
import { adminDashboardQuerySchema } from '../validators/dashboard.schema.js';
import {
  getAdminDashboard as getAdminDashboardService,
  getStaffDashboard as getStaffDashboardService,
  getPetugasDashboard as getPetugasDashboardService,
} from '../services/dashboard.service.js';

/**
 * GET /api/v1/dashboard/admin
 *
 * - Sukses: 200 + widget agregat admin
 * - 403 FORBIDDEN : bukan ADMIN
 * - 401           : middleware chain
 */
export const getAdminDashboard = asyncHandler(async (req, res) => {
  const { days } = adminDashboardQuerySchema.parse(req.query);
  const data = await getAdminDashboardService({ days });

  return sendSuccess(res, { data });
});

/**
 * GET /api/v1/dashboard/staff
 *
 * - Sukses: 200 + summary & recentPermintaan (scope peminta = req.user)
 * - 403 FORBIDDEN : bukan STAFF / mustChangePassword
 * - 401           : middleware chain
 */
export const getStaffDashboard = asyncHandler(async (req, res) => {
  const data = await getStaffDashboardService(req.user.id);

  return sendSuccess(res, { data });
});

/**
 * GET /api/v1/dashboard/petugas
 *
 * - Sukses: 200 + summary tugas petugas
 * - 403 FORBIDDEN : bukan PETUGAS / mustChangePassword
 * - 401           : middleware chain
 */
export const getPetugasDashboard = asyncHandler(async (req, res) => {
  const data = await getPetugasDashboardService(req.user.id);

  return sendSuccess(res, { data });
});
