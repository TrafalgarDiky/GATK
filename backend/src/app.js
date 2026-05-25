import express from 'express';
import cors from 'cors';
import helmet from 'helmet';

import apiRouter from './routes/index.js';
import { errorHandler } from './middlewares/error-handler.js';
import { notFoundHandler } from './middlewares/not-found.js';

/**
 * Buat dan konfigurasi instance Express.
 *
 * Urutan middleware PENTING (Express jalan top-down):
 *   1. helmet       — pasang security headers
 *   2. cors         — izinkan cross-origin request
 *   3. body parser  — parse JSON & form body
 *   4. routes       — semua endpoint /api/v1
 *   5. notFound     — tangkap URL yang tidak cocok (404)
 *   6. errorHandler — tangkap error dari manapun (harus TERAKHIR)
 *
 * @returns {import('express').Express}
 */
export function createApp() {
  const app = express();

  // Security headers otomatis (14+ header: X-Frame-Options, dll)
  app.use(helmet());

  // Izinkan semua origin (permissive untuk development)
  app.use(cors());

  // Parse request body JSON dan form, max 5mb
  app.use(express.json({ limit: '5mb' }));
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  // Semua endpoint di bawah /api/v1
  app.use('/api/v1', apiRouter);

  // 404 handler — harus setelah semua route
  app.use(notFoundHandler);

  // Error handler — harus paling terakhir
  app.use(errorHandler);

  return app;
}
