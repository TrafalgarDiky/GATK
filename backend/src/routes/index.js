import { Router } from 'express';
import { env } from '../config/env.js';

const router = Router();

/**
 * Health check endpoint.
 *
 * GET /api/v1/health
 */
router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'GATK API is running',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

export default router;
