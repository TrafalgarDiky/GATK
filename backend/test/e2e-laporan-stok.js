/**
 * test/e2e-laporan-stok.js
 *
 * E2E Step 6.5 -- GET /laporan/stok & GET /laporan/stok/mutasi via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-laporan-stok.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';

const JENIS_KEYS = ['PERMINTAAN_DISETUJUI', 'RESTOCK', 'PENYESUAIAN'];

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
  const kodeBarang = `ATK-LS-${suffix}`;
  const cleanupEmails = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const petugasToken = await login(base, 'petugas@gatk.dev', 'Petugas123!');

        total++;
        if (adminToken) {
          ok('[setup] admin token received');
          pass++;
        } else {
          fail('[setup] admin token received');
        }

        if (!adminToken) {
          throw new Error('Setup gagal -- abort test');
        }

        const createBarangRes = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang,
            namaBarang: 'Laporan Stok E2E',
            satuan: 'pcs',
            stok: 4,
            stokMinimum: 10,
          },
        });
        const seededBarangId = createBarangRes.body.data?.id;

        const now = new Date();
        const periodFrom = new Date(
          Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0, 0),
        ).toISOString();
        const periodTo = new Date(
          Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0, 23, 59, 59, 999),
        ).toISOString();
        const periodQs = periodQuery(periodFrom, periodTo);

        // --- GET /laporan/stok (snapshot) ---
        const snapRes = await request(base, 'GET', '/laporan/stok', {
          token: adminToken,
        });
        eq('[S1] ADMIN GET /laporan/stok -> 200', 200, snapRes.status);

        const snap = snapRes.body.data;
        const snapItems = snap?.items ?? [];
        const snapRow = snapItems.find((row) => row.kodeBarang === kodeBarang);

        total++;
        if (
          snap?.generatedAt &&
          typeof snap?.summary?.totalBarang === 'number' &&
          Array.isArray(snapItems)
        ) {
          ok('[S2] snapshot has generatedAt + summary + items');
          pass++;
        } else {
          fail('[S2] snapshot has generatedAt + summary + items');
        }

        total++;
        if (snapRow?.isLowStock === true && snapRow.stok === 4 && snapRow.stokMinimum === 10) {
          ok('[S3] isLowStock true when stok <= stokMinimum');
          pass++;
        } else {
          fail('[S3] isLowStock true when stok <= stokMinimum');
        }

        const searchRes = await request(
          base,
          'GET',
          `/laporan/stok?search=${encodeURIComponent(kodeBarang)}`,
          { token: adminToken },
        );
        eq('[S4] search filter -> 200', 200, searchRes.status);
        eq('[S4b] search returns seeded barang only', 1, searchRes.body.data?.items?.length);

        // --- GET /laporan/stok/mutasi ---
        await request(base, 'POST', '/stok/masuk', {
          token: adminToken,
          body: {
            barangId: seededBarangId,
            jumlahMasuk: 3,
            sumber: 'E2E laporan stok',
            tanggal: new Date().toISOString(),
          },
        });

        const mutasiRes = await request(
          base,
          'GET',
          `/laporan/stok/mutasi${periodQs}`,
          { token: adminToken },
        );
        eq('[M1] ADMIN GET /laporan/stok/mutasi -> 200', 200, mutasiRes.status);

        const mutasi = mutasiRes.body.data;
        const byJenis = mutasi?.summary?.byJenis ?? {};

        total++;
        const hasAllJenis = JENIS_KEYS.every((key) => typeof byJenis[key]?.count === 'number');
        if (mutasi?.period?.from && hasAllJenis) {
          ok('[M2] mutasi has period + byJenis keys');
          pass++;
        } else {
          fail('[M2] mutasi has period + byJenis keys');
        }

        total++;
        if ((byJenis.RESTOCK?.count ?? 0) >= 1) {
          ok('[M3] RESTOCK count >= 1 after stok masuk');
          pass++;
        } else {
          fail('[M3] RESTOCK count >= 1 after stok masuk');
        }

        const mutasiRow = (mutasi?.items ?? []).find((row) => row.kodeBarang === kodeBarang);
        total++;
        if (mutasiRow && mutasiRow.masuk >= 3 && mutasiRow.keluar >= 0) {
          ok('[M4] mutasi row has masuk/keluar fields');
          pass++;
        } else {
          fail('[M4] mutasi row has masuk/keluar fields');
        }

        const emptyMutasiRes = await request(
          base,
          'GET',
          '/laporan/stok/mutasi?from=2099-01-01&to=2099-01-31',
          { token: adminToken },
        );
        eq('[M5] empty mutasi period -> 200', 200, emptyMutasiRes.status);
        eq('[M5b] empty mutasi items []', 0, emptyMutasiRes.body.data?.items?.length);

        const invalidMutasiRes = await request(
          base,
          'GET',
          '/laporan/stok/mutasi?from=2026-06-01&to=2026-01-01',
          { token: adminToken },
        );
        eq('[M6] invalid mutasi range -> 422', 422, invalidMutasiRes.status);

        // --- Auth (mutasi endpoint representative) ---
        const staffRes = await request(base, 'GET', '/laporan/stok/mutasi', {
          token: staffToken,
        });
        eq('[A1] STAFF GET /laporan/stok -> 403', 403, staffRes.status);

        const adminStokRes = await request(base, 'GET', '/laporan/stok', {
          token: petugasToken,
        });
        eq('[A2] PETUGAS GET /laporan/stok -> 403', 403, adminStokRes.status);

        const noTokenRes = await request(base, 'GET', '/laporan/stok');
        eq('[A3] no token -> 401', 401, noTokenRes.status);

        const mustEmail = `e2e-laporan-stok-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Laporan Stok Must',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'GET', '/laporan/stok', { token: mustToken });
        eq('[A4] mustChangePassword -> 403', 403, mustRes.status);
        eq(
          '[A4b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        console.log(`\n${pass}/${total} assertions passed`);
        if (pass !== total) process.exitCode = 1;
      } catch (err) {
        console.error(err);
        process.exitCode = 1;
      } finally {
        await prisma.user.deleteMany({ where: { email: { in: cleanupEmails } } });
        server.close(() => resolve());
      }
    });
    server.on('error', reject);
  });

  await prisma.$disconnect();
}

main();
