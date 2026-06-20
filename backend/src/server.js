import 'dotenv/config';
import { env } from './config/env.js';
import { createApp } from './app.js';
import prisma from './config/prisma.js';

async function main() {
  // Cek koneksi database sebelum server start
  await prisma.$connect();
  console.log('✓ PostgreSQL Connected');

  const app = createApp();

  const server = app.listen(env.PORT, env.HOST, () => {
    console.log(`✓ GATK Backend running on http://${env.HOST}:${env.PORT}`);
    console.log(`✓ Environment  : ${env.NODE_ENV}`);
    console.log(`✓ Health check : GET http://localhost:${env.PORT}/api/v1/health`);
  });

  /**
   * Graceful shutdown — tutup server & DB dengan bersih saat di-stop.
   * @param {string} signal
   */
  async function shutdown(signal) {
    console.log(`\n[${signal}] Shutting down...`);
    server.close(async () => {
      await prisma.$disconnect();
      console.log('✓ Server closed.');
      process.exit(0);
    });
  }

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

main().catch((err) => {
  console.error('[FATAL] Server gagal start:', err.message);
  process.exit(1);
});
