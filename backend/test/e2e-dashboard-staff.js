/**
 * test/e2e-dashboard-staff.js
 *
 * E2E Step 6.2 -- GET /dashboard/staff via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-dashboard-staff.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';
import { DASHBOARD_STAFF_STATUS_KEYS } from '../src/validators/dashboard.schema.js';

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

function sumStatusCounts(summary) {
  return DASHBOARD_STAFF_STATUS_KEYS.reduce(
    (acc, key) => acc + (summary?.[key] ?? 0),
    0,
  );
}

function isSortedNewestFirst(recent) {
  for (let i = 1; i < recent.length; i++) {
    const prev = new Date(recent[i - 1].createdAt).getTime();
    const curr = new Date(recent[i].createdAt).getTime();
    if (prev < curr) return false;
  }
  return true;
}

async function main() {
  const app = createApp();
  const suffix = Date.now();
  const cleanupKodes = [];
  const cleanupEmails = [];
  const cleanupPermintaanIds = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const staffUser = await prisma.user.findUnique({
          where: { email: 'staff@gatk.dev' },
        });
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');
        const petugasToken = await login(base, 'petugas@gatk.dev', 'Petugas123!');

        total++;
        if (staffToken && staffUser) {
          ok('[setup] staff login + user found');
          pass++;
        } else {
          fail('[setup] staff login + user found');
        }

        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });

        if (!staffUser || !staffToken || !barang) {
          throw new Error('Setup gagal -- abort test');
        }

        // Seed 6 permintaan untuk staff (uji max 5 recent + sort)
        const baseTime = Date.now() - 6 * 60_000;
        for (let i = 0; i < 6; i++) {
          const kode = `PR-E2E-DS6-${suffix}-${i}`;
          cleanupKodes.push(kode);
          const row = await prisma.permintaan.create({
            data: {
              kodePermintaan: kode,
              pemintaId: staffUser.id,
              statusAdmin: 'MENUNGGU_ADMIN',
              createdAt: new Date(baseTime + i * 60_000),
              items: {
                create: [{ barangId: barang.id, jumlahDiminta: 1 }],
              },
            },
          });
          cleanupPermintaanIds.push(row.id);
        }

        // [1] STAFF GET /dashboard/staff -> 200
        const staffRes = await request(base, 'GET', '/dashboard/staff', {
          token: staffToken,
        });
        eq('[1] STAFF GET /dashboard/staff -> 200', 200, staffRes.status);

        const data = staffRes.body.data;
        const summary = data?.summary;
        const recent = data?.recentPermintaan ?? [];

        // [2] summary contains all status keys
        total++;
        const hasAllKeys = DASHBOARD_STAFF_STATUS_KEYS.every(
          (key) => typeof summary?.[key] === 'number',
        );
        if (hasAllKeys && typeof summary?.total === 'number') {
          ok('[2] summary contains all status keys + total');
          pass++;
        } else {
          fail('[2] summary contains all status keys + total');
        }

        // [3] total benar
        eq('[3] summary.total equals sum of statuses', sumStatusCounts(summary), summary?.total);

        // [4] recent max 5
        total++;
        if (recent.length <= 5) {
          ok('[4] recentPermintaan length <= 5', `len=${recent.length}`);
          pass++;
        } else {
          fail('[4] recentPermintaan length <= 5', `len=${recent.length}`);
        }

        // [5] recent newest first
        total++;
        if (isSortedNewestFirst(recent)) {
          ok('[5] recentPermintaan sorted newest first');
          pass++;
        } else {
          fail('[5] recentPermintaan sorted newest first');
        }

        total++;
        const firstKode = recent[0]?.kodePermintaan;
        const expectNewest = `PR-E2E-DS6-${suffix}-5`;
        if (firstKode === expectNewest) {
          ok('[5b] newest seeded permintaan is first', firstKode);
          pass++;
        } else {
          fail('[5b] newest seeded permintaan is first', `(got ${firstKode})`);
        }

        total++;
        const hasNoNestedItems = recent.every(
          (row) =>
            row.items === undefined &&
            row.barang === undefined &&
            typeof row.jumlahItem === 'number',
        );
        if (hasNoNestedItems) {
          ok('[5c] recent rows have jumlahItem without nested items');
          pass++;
        } else {
          fail('[5c] recent rows have jumlahItem without nested items');
        }

        // [6] ADMIN -> 403
        const adminRes = await request(base, 'GET', '/dashboard/staff', {
          token: adminToken,
        });
        eq('[6] ADMIN GET /dashboard/staff -> 403', 403, adminRes.status);

        // [7] PETUGAS -> 403
        const petugasRes = await request(base, 'GET', '/dashboard/staff', {
          token: petugasToken,
        });
        eq('[7] PETUGAS GET /dashboard/staff -> 403', 403, petugasRes.status);

        // [8] no token -> 401
        const noTokenRes = await request(base, 'GET', '/dashboard/staff');
        eq('[8] no token -> 401', 401, noTokenRes.status);

        // [9] mustChangePassword -> 403
        const mustEmail = `e2e-dash-staff-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Dash Staff Must',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'STAFF',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'GET', '/dashboard/staff', {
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
