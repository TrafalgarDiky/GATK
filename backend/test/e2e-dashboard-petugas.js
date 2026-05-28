/**
 * test/e2e-dashboard-petugas.js
 *
 * E2E Step 6.3 -- GET /dashboard/petugas via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-dashboard-petugas.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';
import { DASHBOARD_PETUGAS_COMPLETED_WINDOW_DAYS } from '../src/validators/dashboard.schema.js';

const PADW = 64;
const ok = (n, ...x) => console.log(`  PASS  ${n.padEnd(PADW)}`, ...x);
const fail = (n, ...x) => console.log(`  FAIL  ${n.padEnd(PADW)}`, ...x);

let pass = 0;
let total = 0;

const eq = (name, expect, actual, extra) => {
  total++;
  if (actual === expect) {
    ok(name, extra ?? '');
    pass++;
  } else {
    fail(name, `(expect ${expect}, got ${actual})`, extra ?? '');
  }
};

async function request(base, method, path, { body, token } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

async function login(base, email, password) {
  const res = await request(base, 'POST', '/auth/login', {
    body: { email, password },
  });
  return res.body.data?.tokens?.accessToken;
}

function buildWindowBounds() {
  const to = new Date();
  const from = new Date(
    to.getTime() - DASHBOARD_PETUGAS_COMPLETED_WINDOW_DAYS * 24 * 60 * 60 * 1000,
  );
  return { from, to };
}

function isNonNegInt(value) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

async function main() {
  const app = createApp();
  const suffix = Date.now();
  const cleanupEmails = [];
  const cleanupPermintaanIds = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const petugasUser = await prisma.user.findUnique({
          where: { email: 'petugas@gatk.dev' },
        });
        const petugasToken = await login(base, 'petugas@gatk.dev', 'Petugas123!');
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');

        total++;
        if (petugasToken && petugasUser) {
          ok('[setup] petugas login + user found');
          pass++;
        } else {
          fail('[setup] petugas login + user found');
        }

        if (!petugasToken || !petugasUser) {
          throw new Error('Setup gagal -- abort test');
        }

        const windowBounds = buildWindowBounds();

        const expectedAvailable = await prisma.tugasPetugas.count({
          where: { statusTugas: 'MENUNGGU', petugasId: null },
        });
        const expectedActive = await prisma.tugasPetugas.count({
          where: {
            petugasId: petugasUser.id,
            statusTugas: { in: ['DIAMBIL', 'SEDANG_DIANTAR'] },
          },
        });
        const expectedCompletedTotal = await prisma.tugasPetugas.count({
          where: { petugasId: petugasUser.id, statusTugas: 'SELESAI' },
        });
        const expectedCompleted7d = await prisma.tugasPetugas.count({
          where: {
            petugasId: petugasUser.id,
            statusTugas: 'SELESAI',
            updatedAt: { gte: windowBounds.from, lte: windowBounds.to },
          },
        });

        // [1] PETUGAS GET /dashboard/petugas -> 200
        const petugasRes = await request(base, 'GET', '/dashboard/petugas', {
          token: petugasToken,
        });
        eq('[1] PETUGAS GET /dashboard/petugas -> 200', 200, petugasRes.status);

        const summary = petugasRes.body.data?.summary;
        const window = petugasRes.body.data?.window;

        // [2] availableCount number
        total++;
        if (isNonNegInt(summary?.availableCount)) {
          ok('[2] availableCount is non-negative integer');
          pass++;
        } else {
          fail('[2] availableCount is non-negative integer');
        }

        eq(
          '[2b] availableCount matches DB rule',
          expectedAvailable,
          summary?.availableCount,
        );

        // [3] activeCount includes DIAMBIL + SEDANG_DIANTAR
        total++;
        if (isNonNegInt(summary?.activeCount)) {
          ok('[3] activeCount is non-negative integer');
          pass++;
        } else {
          fail('[3] activeCount is non-negative integer');
        }

        eq('[3b] activeCount matches DIAMBIL+SEDANG_DIANTAR', expectedActive, summary?.activeCount);

        // [4] completedTotal number
        total++;
        if (isNonNegInt(summary?.completedTotal)) {
          ok('[4] completedTotal is non-negative integer');
          pass++;
        } else {
          fail('[4] completedTotal is non-negative integer');
        }

        eq('[4b] completedTotal matches DB', expectedCompletedTotal, summary?.completedTotal);

        // [5] completedLast7Days number
        total++;
        if (isNonNegInt(summary?.completedLast7Days)) {
          ok('[5] completedLast7Days is non-negative integer');
          pass++;
        } else {
          fail('[5] completedLast7Days is non-negative integer');
        }

        eq(
          '[5b] completedLast7Days matches DB window',
          expectedCompleted7d,
          summary?.completedLast7Days,
        );

        eq('[5c] window.days = 7', 7, window?.days);

        // [6] STAFF -> 403
        const staffRes = await request(base, 'GET', '/dashboard/petugas', {
          token: staffToken,
        });
        eq('[6] STAFF GET /dashboard/petugas -> 403', 403, staffRes.status);

        // [7] ADMIN -> 403
        const adminRes = await request(base, 'GET', '/dashboard/petugas', {
          token: adminToken,
        });
        eq('[7] ADMIN GET /dashboard/petugas -> 403', 403, adminRes.status);

        // [8] no token -> 401
        const noTokenRes = await request(base, 'GET', '/dashboard/petugas');
        eq('[8] no token -> 401', 401, noTokenRes.status);

        // [9] mustChangePassword -> 403
        const mustEmail = `e2e-dash-petugas-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Dash Petugas Must',
            email: mustEmail,
            divisi: 'GA',
            passwordHash: await hashPassword('InitPass1'),
            role: 'PETUGAS',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'GET', '/dashboard/petugas', {
          token: mustToken,
        });
        eq('[9] mustChangePassword -> 403', 403, mustRes.status);
        eq(
          '[9b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        console.log(`\n${pass}/${total} assertions passed`);
        if (pass !== total) process.exitCode = 1;
      } catch (err) {
        console.error(err);
        process.exitCode = 1;
      } finally {
        if (cleanupPermintaanIds.length > 0) {
          await prisma.permintaan.deleteMany({
            where: { id: { in: cleanupPermintaanIds } },
          });
        }
        await prisma.user.deleteMany({ where: { email: { in: cleanupEmails } } });
        server.close(() => resolve());
      }
    });
    server.on('error', reject);
  });

  await prisma.$disconnect();
}

main();
