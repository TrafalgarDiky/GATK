/**
 * test/e2e-user-read.js
 *
 * E2E Step 3.2.1 -- GET /users & GET /users/:id via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-user-read.js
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

function responseHasPasswordHash(value) {
  if (value === null || value === undefined) return false;
  if (typeof value !== 'object') return false;
  if (Object.prototype.hasOwnProperty.call(value, 'passwordHash')) return true;
  return Object.values(value).some((entry) => responseHasPasswordHash(entry));
}

async function main() {
  const app = createApp();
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

        // [1] default list -> 200 + meta
        const listRes = await request(base, 'GET', '/users', { token: adminToken });
        eq('[1] GET /users default -> 200', 200, listRes.status);
        eq('[1b] response has meta.total', true, typeof listRes.body.data?.meta?.total === 'number');
        eq('[1c] response has items array', true, Array.isArray(listRes.body.data?.items));
        eq('[1d] meta.total >= 3 (seed)', true, listRes.body.data.meta.total >= 3);

        const sampleId = listRes.body.data.items[0]?.id;
        total++;
        if (sampleId) {
          ok('[1e] sample user id from list');
          pass++;
        } else {
          fail('[1e] sample user id from list', '(missing)');
        }

        // [2] search=staff@gatk -> filtered
        const searchRes = await request(base, 'GET', '/users?search=staff@gatk', {
          token: adminToken,
        });
        eq('[2] GET /users?search=staff@gatk -> 200', 200, searchRes.status);
        eq('[2b] search finds staff user', 1, searchRes.body.data?.items?.length);
        eq(
          '[2c] matched email staff@gatk.dev',
          'staff@gatk.dev',
          searchRes.body.data?.items?.[0]?.email,
        );

        // [3] filter role=STAFF -> works
        const roleRes = await request(base, 'GET', '/users?role=STAFF', { token: adminToken });
        eq('[3] GET /users?role=STAFF -> 200', 200, roleRes.status);
        total++;
        const staffItems = roleRes.body.data?.items ?? [];
        if (staffItems.length >= 1 && staffItems.every((u) => u.role === 'STAFF')) {
          ok('[3b] role filter returns STAFF only');
          pass++;
        } else {
          fail('[3b] role filter returns STAFF only', `count=${staffItems.length}`);
        }

        // [4] filter statusAkun=BELUM_VERIFIKASI -> works
        const pendingEmail = `e2e-user-pending-${Date.now()}@gatk.dev`;
        cleanupEmails.push(pendingEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Pending User',
            email: pendingEmail,
            divisi: 'HR',
            passwordHash: await hashPassword('Pending123'),
            role: 'STAFF',
            statusAkun: 'BELUM_VERIFIKASI',
            mustChangePassword: false,
          },
        });

        const statusRes = await request(base, 'GET', '/users?statusAkun=BELUM_VERIFIKASI', {
          token: adminToken,
        });
        eq('[4] GET /users?statusAkun=BELUM_VERIFIKASI -> 200', 200, statusRes.status);
        total++;
        const pendingItems = statusRes.body.data?.items ?? [];
        if (
          pendingItems.length >= 1 &&
          pendingItems.every((u) => u.statusAkun === 'BELUM_VERIFIKASI')
        ) {
          ok('[4b] statusAkun filter returns BELUM_VERIFIKASI only');
          pass++;
        } else {
          fail('[4b] statusAkun filter returns BELUM_VERIFIKASI only', `count=${pendingItems.length}`);
        }
        total++;
        if (pendingItems.some((u) => u.email === pendingEmail)) {
          ok('[4c] pending user included in filter result');
          pass++;
        } else {
          fail('[4c] pending user included in filter result');
        }

        // [5] get by id valid -> 200
        const detailRes = await request(base, 'GET', `/users/${sampleId}`, { token: adminToken });
        eq('[5] GET /users/:id valid -> 200', 200, detailRes.status);
        eq('[5b] detail id matches', sampleId, detailRes.body.data?.id);

        // [6] invalid id -> 404 USER_NOT_FOUND
        const missingRes = await request(base, 'GET', '/users/clxxxxxxxxxxxxxxxxxxxxxxxxx', {
          token: adminToken,
        });
        eq('[6] GET /users/:id missing -> 404', 404, missingRes.status);
        eq('[6b] error code USER_NOT_FOUND', 'USER_NOT_FOUND', missingRes.body.error?.code);

        // [7] STAFF access -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffListRes = await request(base, 'GET', '/users', { token: staffToken });
        eq('[7] STAFF GET /users -> 403', 403, staffListRes.status);
        eq('[7b] error code FORBIDDEN', 'FORBIDDEN', staffListRes.body.error?.code);

        // [8] no token -> 401 MISSING_TOKEN
        const noTokenRes = await request(base, 'GET', '/users');
        eq('[8] GET /users no token -> 401', 401, noTokenRes.status);
        eq('[8b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [9] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-user-must-${Date.now()}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Admin Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'GET', '/users', { token: mustToken });
        eq('[9] mustChangePassword GET /users -> 403', 403, mustRes.status);
        eq(
          '[9b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        // [10] passwordHash tidak pernah muncul response
        total++;
        const noHashInList = !responseHasPasswordHash(listRes.body);
        const noHashInDetail = !responseHasPasswordHash(detailRes.body);
        if (noHashInList && noHashInDetail) {
          ok('[10] passwordHash absent from list/detail responses');
          pass++;
        } else {
          fail('[10] passwordHash absent from list/detail responses');
        }

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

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
