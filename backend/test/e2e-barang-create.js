/**
 * test/e2e-barang-create.js
 *
 * E2E Step 3.1.2b -- POST /barang via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-barang-create.js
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

async function main() {
  const app = createApp();
  const suffix = Date.now();
  const kodeCreate = `atk-e2e-${suffix}`;
  const kodeUpper = kodeCreate.toUpperCase();
  const createdKodes = [kodeUpper];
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

        // [1] ADMIN create happy path -> 201
        const createRes = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang: kodeCreate,
            namaBarang: 'Barang E2E Create',
            satuan: 'pcs',
            stok: 7,
            stokMinimum: 1,
          },
        });
        eq('[1] ADMIN POST /barang -> 201', 201, createRes.status);
        eq('[1b] response has barang id', true, typeof createRes.body.data?.id === 'string');
        eq('[1c] stok persisted', 7, createRes.body.data?.stok);

        // [2] lowercase kodeBarang -> stored uppercase
        eq('[2] kodeBarang stored uppercase', kodeUpper, createRes.body.data?.kodeBarang);

        // [3] duplicate kodeBarang -> 409 DUPLICATE_ENTRY
        const dupRes = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang: kodeCreate,
            namaBarang: 'Barang Duplicate',
            satuan: 'box',
          },
        });
        eq('[3] duplicate kodeBarang -> 409', 409, dupRes.status);
        eq('[3b] error code DUPLICATE_ENTRY', 'DUPLICATE_ENTRY', dupRes.body.error?.code);

        // [4] STAFF create -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffRes = await request(base, 'POST', '/barang', {
          token: staffToken,
          body: {
            kodeBarang: `ATK-STAFF-${suffix}`,
            namaBarang: 'Barang Staff Forbidden',
            satuan: 'pcs',
          },
        });
        eq('[4] STAFF POST /barang -> 403', 403, staffRes.status);
        eq('[4b] error code FORBIDDEN', 'FORBIDDEN', staffRes.body.error?.code);

        // [5] no token -> 401 MISSING_TOKEN
        const noTokenRes = await request(base, 'POST', '/barang', {
          body: {
            kodeBarang: `ATK-NOTOKEN-${suffix}`,
            namaBarang: 'Barang No Token',
            satuan: 'pcs',
          },
        });
        eq('[5] POST /barang no token -> 401', 401, noTokenRes.status);
        eq('[5b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [6] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-create-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Create Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'POST', '/barang', {
          token: mustToken,
          body: {
            kodeBarang: `ATK-MUST-${suffix}`,
            namaBarang: 'Barang Must Change',
            satuan: 'pcs',
          },
        });
        eq('[6] mustChangePassword POST /barang -> 403', 403, mustRes.status);
        eq(
          '[6b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        // [7] invalid body -> 422 VALIDATION_ERROR
        const invalidRes = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang: 'AB',
            namaBarang: 'XY',
            satuan: '',
          },
        });
        eq('[7] invalid body -> 422', 422, invalidRes.status);
        eq('[7b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', invalidRes.body.error?.code);

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

        await prisma.barang.deleteMany({ where: { kodeBarang: { in: createdKodes } } });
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
