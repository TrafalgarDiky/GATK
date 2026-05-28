/**
 * test/e2e-laporan-pengeluaran.js
 *
 * E2E Step 6.4 -- GET /laporan/pengeluaran via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-laporan-pengeluaran.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';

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

async function approvePermintaan(base, staffToken, adminToken, barangId, jumlah) {
  const createRes = await request(base, 'POST', '/permintaan', {
    token: staffToken,
    body: { items: [{ barangId, jumlahDiminta: jumlah }] },
  });

  const permintaanId = createRes.body.data?.id;
  await request(base, 'POST', `/permintaan/${permintaanId}/lock`, {
    token: adminToken,
  });
  await request(base, 'POST', `/permintaan/${permintaanId}/approve`, {
    token: adminToken,
  });

  return permintaanId;
}

function isSortedTotalKeluarDesc(items) {
  for (let i = 1; i < items.length; i++) {
    if (items[i - 1].totalKeluar < items[i].totalKeluar) return false;
  }
  return true;
}

function periodQuery(from, to) {
  const params = new URLSearchParams();
  if (from) params.set('from', from);
  if (to) params.set('to', to);
  const qs = params.toString();
  return qs ? `?${qs}` : '';
}

async function main() {
  const app = createApp();
  const suffix = Date.now();
  const kodeA = `ATK-LP-A-${suffix}`;
  const kodeB = `ATK-LP-B-${suffix}`;
  const cleanupEmails = [];
  const cleanupPermintaanIds = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const petugasToken = await login(base, 'petugas@gatk.dev', 'Petugas123!');

        total++;
        if (adminToken && staffToken) {
          ok('[setup] admin + staff tokens');
          pass++;
        } else {
          fail('[setup] admin + staff tokens');
        }

        if (!adminToken || !staffToken) {
          throw new Error('Setup gagal -- abort test');
        }

        const now = new Date();
        const periodFrom = new Date(
          Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0),
        ).toISOString();
        const periodTo = new Date(
          Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999),
        ).toISOString();
        const periodQs = periodQuery(periodFrom, periodTo);

        const barangARes = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang: kodeA,
            namaBarang: 'Laporan Pengeluaran A',
            satuan: 'pcs',
            stok: 50,
            stokMinimum: 1,
          },
        });
        const barangBRes = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang: kodeB,
            namaBarang: 'Laporan Pengeluaran B',
            satuan: 'box',
            stok: 50,
            stokMinimum: 1,
          },
        });

        const barangAId = barangARes.body.data?.id;
        const barangBId = barangBRes.body.data?.id;

        const permA = await approvePermintaan(base, staffToken, adminToken, barangAId, 5);
        const permB = await approvePermintaan(base, staffToken, adminToken, barangBId, 2);
        cleanupPermintaanIds.push(permA, permB);

        // [1] ADMIN -> 200
        const adminRes = await request(
          base,
          'GET',
          `/laporan/pengeluaran${periodQs}`,
          { token: adminToken },
        );
        eq('[1] ADMIN GET /laporan/pengeluaran -> 200', 200, adminRes.status);

        const data = adminRes.body.data;
        const items = data?.items ?? [];

        // [2] summary + items
        total++;
        if (
          data?.period?.from &&
          data?.period?.to &&
          typeof data?.summary?.totalBarang === 'number' &&
          typeof data?.summary?.totalUnitKeluar === 'number' &&
          Array.isArray(items)
        ) {
          ok('[2] response has period + summary + items');
          pass++;
        } else {
          fail('[2] response has period + summary + items');
        }

        // [3] totalKeluar positive
        total++;
        const hasPositive = items.some((row) => row.totalKeluar > 0);
        if (hasPositive) {
          ok('[3] at least one totalKeluar > 0');
          pass++;
        } else {
          fail('[3] at least one totalKeluar > 0');
        }

        total++;
        if (items.every((row) => row.totalKeluar > 0)) {
          ok('[3b] all totalKeluar values positive');
          pass++;
        } else {
          fail('[3b] all totalKeluar values positive');
        }

        // [4] sort DESC
        total++;
        if (isSortedTotalKeluarDesc(items)) {
          ok('[4] items sorted totalKeluar DESC');
          pass++;
        } else {
          fail('[4] items sorted totalKeluar DESC');
        }

        const rowA = items.find((row) => row.kodeBarang === kodeA);
        const rowB = items.find((row) => row.kodeBarang === kodeB);
        eq('[4b] seeded barang A totalKeluar = 5', 5, rowA?.totalKeluar);
        eq('[4c] seeded barang B totalKeluar = 2', 2, rowB?.totalKeluar);

        total++;
        if (rowA && rowB && rowA.totalKeluar > rowB.totalKeluar) {
          ok('[4d] seeded A totalKeluar > seeded B (DESC among seeded)');
          pass++;
        } else {
          fail('[4d] seeded A totalKeluar > seeded B (DESC among seeded)');
        }

        // [5] empty period -> []
        const emptyRes = await request(
          base,
          'GET',
          '/laporan/pengeluaran?from=2099-01-01&to=2099-01-31',
          { token: adminToken },
        );
        eq('[5] empty period -> 200', 200, emptyRes.status);
        eq('[5b] empty items []', 0, emptyRes.body.data?.items?.length);
        eq('[5c] empty totalBarang 0', 0, emptyRes.body.data?.summary?.totalBarang);

        // [6] invalid range -> 422
        const invalidRes = await request(
          base,
          'GET',
          '/laporan/pengeluaran?from=2026-06-01&to=2026-01-01',
          { token: adminToken },
        );
        eq('[6] invalid range -> 422', 422, invalidRes.status);

        // [7] STAFF -> 403
        const staffRes = await request(base, 'GET', '/laporan/pengeluaran', {
          token: staffToken,
        });
        eq('[7] STAFF -> 403', 403, staffRes.status);

        // [8] PETUGAS -> 403
        const petugasRes = await request(base, 'GET', '/laporan/pengeluaran', {
          token: petugasToken,
        });
        eq('[8] PETUGAS -> 403', 403, petugasRes.status);

        // [9] no token -> 401
        const noTokenRes = await request(base, 'GET', '/laporan/pengeluaran');
        eq('[9] no token -> 401', 401, noTokenRes.status);

        // [10] mustChangePassword -> 403
        const mustEmail = `e2e-laporan-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Laporan Must',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'GET', '/laporan/pengeluaran', {
          token: mustToken,
        });
        eq('[10] mustChangePassword -> 403', 403, mustRes.status);
        eq(
          '[10b] error code PASSWORD_CHANGE_REQUIRED',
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
