/**
 * test/e2e-barang-low-stock.js
 *
 * E2E Step 3.1.4 -- GET /barang/low-stock via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-barang-low-stock.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';

const SAFE_KEYS = [
  'createdAt',
  'deskripsi',
  'gambarUrl',
  'id',
  'kodeBarang',
  'namaBarang',
  'satuan',
  'stok',
  'stokMinimum',
  'updatedAt',
].sort();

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
  const cleanupKodes = [`ATK-LOW-A-${suffix}`, `ATK-LOW-B-${suffix}`];
  const cleanupEmails = [];

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');
        total++;
        if (adminToken) {
          ok('[setup] admin login token received');
          pass++;
        } else {
          fail('[setup] admin login token received', '(missing)');
        }

        // [7] empty result still 200 + [] (seed barang all above minimum)
        const emptyRes = await request(base, 'GET', '/barang/low-stock', { token: adminToken });
        eq('[7] empty low-stock -> 200', 200, emptyRes.status);
        eq('[7b] data is empty array', true, Array.isArray(emptyRes.body.data) && emptyRes.body.data.length === 0);

        // Seed low-stock barang for filter/sort tests (B stok lebih kecil -> sort first)
        await prisma.barang.createMany({
          data: [
            {
              kodeBarang: `ATK-LOW-A-${suffix}`,
              namaBarang: 'Low Stock A',
              satuan: 'pcs',
              stok: 3,
              stokMinimum: 5,
            },
            {
              kodeBarang: `ATK-LOW-B-${suffix}`,
              namaBarang: 'Low Stock B',
              satuan: 'box',
              stok: 1,
              stokMinimum: 10,
            },
          ],
        });

        // [1] ADMIN GET /low-stock -> 200
        const lowRes = await request(base, 'GET', '/barang/low-stock', { token: adminToken });
        eq('[1] ADMIN GET /low-stock -> 200', 200, lowRes.status);
        const items = lowRes.body.data ?? [];

        // [2] hanya barang stok <= stokMinimum
        total++;
        if (items.length >= 2 && items.every((b) => b.stok <= b.stokMinimum)) {
          ok('[2] all items stok <= stokMinimum');
          pass++;
        } else {
          fail('[2] all items stok <= stokMinimum', `count=${items.length}`);
        }

        // [3] sort stok ASC verified
        total++;
        const testItems = items.filter((b) => cleanupKodes.includes(b.kodeBarang));
        if (
          testItems.length === 2 &&
          testItems[0].kodeBarang === `ATK-LOW-B-${suffix}` &&
          testItems[1].kodeBarang === `ATK-LOW-A-${suffix}`
        ) {
          ok('[3] sort stok ASC (B before A)');
          pass++;
        } else {
          fail('[3] sort stok ASC (B before A)', JSON.stringify(testItems.map((b) => b.kodeBarang)));
        }

        // verify toSafeBarang whitelist (no leak)
        total++;
        const keys = Object.keys(items[0] ?? {}).sort();
        if (JSON.stringify(keys) === JSON.stringify(SAFE_KEYS)) {
          ok('[verify] toSafeBarang whitelist keys only');
          pass++;
        } else {
          fail('[verify] toSafeBarang whitelist keys only', keys.join(','));
        }

        // [4] STAFF -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffRes = await request(base, 'GET', '/barang/low-stock', { token: staffToken });
        eq('[4] STAFF GET /low-stock -> 403', 403, staffRes.status);
        eq('[4b] error code FORBIDDEN', 'FORBIDDEN', staffRes.body.error?.code);

        // [5] no token -> 401 MISSING_TOKEN
        const noTokenRes = await request(base, 'GET', '/barang/low-stock');
        eq('[5] no token -> 401', 401, noTokenRes.status);
        eq('[5b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [6] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-low-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Low Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'GET', '/barang/low-stock', { token: mustToken });
        eq('[6] mustChangePassword -> 403', 403, mustRes.status);
        eq(
          '[6b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

        await prisma.barang.deleteMany({ where: { kodeBarang: { in: cleanupKodes } } });
        await prisma.user.deleteMany({ where: { email: { in: cleanupEmails } } });
        server.close();
        await prisma.$disconnect();
        process.exit(pass === total ? 0 : 1);
      } catch (err) {
        reject(err);
      }
    });
  });
}

main().catch(async (err) => {
  console.error('[FATAL]', err);
  await prisma.$disconnect();
  process.exit(1);
});
