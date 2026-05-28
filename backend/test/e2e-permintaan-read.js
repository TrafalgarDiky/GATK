/**
 * test/e2e-permintaan-read.js
 *
 * E2E Step 4.1b -- GET /permintaan & GET /permintaan/:id via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-permintaan-read.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';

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

async function main() {
  const app = createApp();
  const suffix = Date.now();
  const createdPermintaanIds = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');
        const petugasToken = await login(base, 'petugas@gatk.dev', 'Petugas123!');

        const staffUser = await prisma.user.findUnique({
          where: { email: 'staff@gatk.dev' },
        });
        const adminUser = await prisma.user.findUnique({
          where: { email: 'admin@gatk.dev' },
        });
        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });

        total++;
        if (staffToken && adminToken && staffUser && adminUser && barang) {
          ok('[setup] tokens + seed data ready');
          pass++;
        } else {
          fail('[setup] tokens + seed data ready', '(missing)');
        }

        if (!staffToken || !barang || !staffUser) {
          throw new Error('Setup gagal -- abort test');
        }

        // Buat permintaan milik staff via API
        const createRes = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: { items: [{ barangId: barang.id, jumlahDiminta: 1 }] },
        });
        const staffPermintaanId = createRes.body.data?.id;
        const staffKode = createRes.body.data?.kodePermintaan;

        if (staffPermintaanId) {
          createdPermintaanIds.push(staffPermintaanId);
        }

        // Permintaan "orang lain" (peminta admin) untuk test scope STAFF
        const otherPermintaan = await prisma.permintaan.create({
          data: {
            kodePermintaan: `PR-READ-OTHER-${suffix}`,
            pemintaId: adminUser.id,
            statusAdmin: 'MENUNGGU_ADMIN',
            items: {
              create: [{ barangId: barang.id, jumlahDiminta: 1 }],
            },
          },
        });
        createdPermintaanIds.push(otherPermintaan.id);

        // [1] STAFF list -> hanya milik sendiri
        const staffListRes = await request(base, 'GET', '/permintaan', {
          token: staffToken,
        });
        eq('[1] STAFF GET /permintaan -> 200', 200, staffListRes.status);
        total++;
        const staffItems = staffListRes.body.data?.items ?? [];
        if (
          staffItems.length >= 1 &&
          staffItems.every((row) => row.pemintaId === staffUser.id)
        ) {
          ok('[1b] STAFF list only own permintaan');
          pass++;
        } else {
          fail('[1b] STAFF list only own permintaan', `count=${staffItems.length}`);
        }

        // [2] STAFF detail own -> 200 + items
        const staffDetailRes = await request(base, 'GET', `/permintaan/${staffPermintaanId}`, {
          token: staffToken,
        });
        eq('[2] STAFF GET own detail -> 200', 200, staffDetailRes.status);
        eq('[2b] detail has items', 1, staffDetailRes.body.data?.items?.length);
        eq('[2c] detail has peminta summary', staffUser.id, staffDetailRes.body.data?.peminta?.id);

        // [3] STAFF detail other -> 404
        const staffOtherRes = await request(base, 'GET', `/permintaan/${otherPermintaan.id}`, {
          token: staffToken,
        });
        eq('[3] STAFF GET other detail -> 404', 404, staffOtherRes.status);
        eq(
          '[3b] error code PERMINTAAN_NOT_FOUND',
          'PERMINTAAN_NOT_FOUND',
          staffOtherRes.body.error?.code,
        );

        // [4] ADMIN list -> 200 + meta
        const adminListRes = await request(base, 'GET', '/permintaan', {
          token: adminToken,
        });
        eq('[4] ADMIN GET /permintaan -> 200', 200, adminListRes.status);
        eq('[4b] meta.total >= 2', true, (adminListRes.body.data?.meta?.total ?? 0) >= 2);

        // [5] ADMIN search by kode
        const searchRes = await request(
          base,
          'GET',
          `/permintaan?search=${encodeURIComponent(staffKode)}`,
          { token: adminToken },
        );
        eq('[5] ADMIN search kode -> 200', 200, searchRes.status);
        eq('[5b] search finds permintaan', 1, searchRes.body.data?.items?.length);

        // [6] ADMIN filter status
        const statusRes = await request(base, 'GET', '/permintaan?status=MENUNGGU_ADMIN', {
          token: adminToken,
        });
        eq('[6] ADMIN filter status -> 200', 200, statusRes.status);
        total++;
        const pendingItems = statusRes.body.data?.items ?? [];
        if (
          pendingItems.length >= 1 &&
          pendingItems.every((row) => row.statusAdmin === 'MENUNGGU_ADMIN')
        ) {
          ok('[6b] status filter MENUNGGU_ADMIN only');
          pass++;
        } else {
          fail('[6b] status filter MENUNGGU_ADMIN only');
        }

        // [7] ADMIN detail other peminta -> 200
        const adminDetailRes = await request(base, 'GET', `/permintaan/${otherPermintaan.id}`, {
          token: adminToken,
        });
        eq('[7] ADMIN GET any detail -> 200', 200, adminDetailRes.status);

        // [8] PETUGAS forbidden
        const petugasListRes = await request(base, 'GET', '/permintaan', {
          token: petugasToken,
        });
        eq('[8] PETUGAS GET /permintaan -> 403', 403, petugasListRes.status);

        console.log(`\n=== ${pass}/${total} passed ===`);
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        for (const id of createdPermintaanIds) {
          await prisma.permintaan.delete({ where: { id } }).catch(() => {});
        }
        server.close();
        await prisma.$disconnect();
      }
    });
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
