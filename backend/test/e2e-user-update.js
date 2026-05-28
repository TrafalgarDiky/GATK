/**
 * test/e2e-user-update.js
 *
 * E2E Step 3.2.4 -- PATCH /users/:id via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-user-update.js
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

async function adminCreateUser(base, adminToken, { email, role = 'STAFF' }) {
  return request(base, 'POST', '/users', {
    token: adminToken,
    body: {
      nama: 'E2E Patch Target',
      email,
      divisi: 'HR',
      role,
    },
  });
}

async function main() {
  const app = createApp();
  const ts = Date.now();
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

        const targetEmail = `e2e-patch-target-${ts}@gatk.dev`;
        cleanupEmails.push(targetEmail);
        const createRes = await adminCreateUser(base, adminToken, { email: targetEmail });
        const targetId = createRes.body.data?.user?.id;
        total++;
        if (targetId) {
          ok('[setup] target user created for PATCH tests');
          pass++;
        } else {
          fail('[setup] target user created for PATCH tests', '(missing id)');
        }

        const adminUser = await prisma.user.findUnique({ where: { email: 'admin@gatk.dev' } });

        // [1] ADMIN patch nama -> 200
        const patchNama = await request(base, 'PATCH', `/users/${targetId}`, {
          token: adminToken,
          body: { nama: 'Nama User Diupdate' },
        });
        eq('[1] ADMIN PATCH nama -> 200', 200, patchNama.status);
        eq('[1b] response nama updated', 'Nama User Diupdate', patchNama.body.data?.nama);

        // [2] DB verify nama berubah
        const dbAfterNama = await prisma.user.findUnique({ where: { id: targetId } });
        eq('[2] DB nama persisted', 'Nama User Diupdate', dbAfterNama?.nama);

        // [3] patch divisi -> 200
        const patchDivisi = await request(base, 'PATCH', `/users/${targetId}`, {
          token: adminToken,
          body: { divisi: 'Finance' },
        });
        eq('[3] PATCH divisi -> 200', 200, patchDivisi.status);
        eq('[3b] response divisi Finance', 'Finance', patchDivisi.body.data?.divisi);

        // [4] patch role STAFF -> PETUGAS -> 200
        const patchRole = await request(base, 'PATCH', `/users/${targetId}`, {
          token: adminToken,
          body: { role: 'PETUGAS' },
        });
        eq('[4] PATCH role STAFF->PETUGAS -> 200', 200, patchRole.status);
        eq('[4b] response role PETUGAS', 'PETUGAS', patchRole.body.data?.role);

        // [5] empty body -> 422 VALIDATION_ERROR
        const emptyPatch = await request(base, 'PATCH', `/users/${targetId}`, {
          token: adminToken,
          body: {},
        });
        eq('[5] empty PATCH body -> 422', 422, emptyPatch.status);
        eq('[5b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', emptyPatch.body.error?.code);

        // [6] invalid id -> 404 USER_NOT_FOUND
        const missingPatch = await request(base, 'PATCH', '/users/clxxxxxxxxxxxxxxxxxxxxxxxxx', {
          token: adminToken,
          body: { nama: 'Should Fail' },
        });
        eq('[6] invalid id PATCH -> 404', 404, missingPatch.status);
        eq('[6b] error code USER_NOT_FOUND', 'USER_NOT_FOUND', missingPatch.body.error?.code);

        // [7] email immutable (body email ignored)
        const patchEmail = await request(base, 'PATCH', `/users/${targetId}`, {
          token: adminToken,
          body: {
            nama: 'Nama Tetap Email Immutable',
            email: `ignored-${ts}@gatk.dev`,
          },
        });
        eq('[7] PATCH with email in body -> 200', 200, patchEmail.status);
        eq('[7b] email unchanged', targetEmail, patchEmail.body.data?.email);
        const dbAfterEmail = await prisma.user.findUnique({ where: { id: targetId } });
        eq('[7c] DB email unchanged', targetEmail, dbAfterEmail?.email);

        // [8] statusAkun immutable
        const beforeStatus = dbAfterEmail?.statusAkun;
        const patchStatus = await request(base, 'PATCH', `/users/${targetId}`, {
          token: adminToken,
          body: {
            divisi: 'GA',
            statusAkun: 'DITOLAK',
          },
        });
        eq('[8] PATCH with statusAkun in body -> 200', 200, patchStatus.status);
        eq('[8b] statusAkun unchanged', beforeStatus, patchStatus.body.data?.statusAkun);

        // [9] admin self role change -> 422 CANNOT_CHANGE_OWN_ROLE
        const selfRolePatch = await request(base, 'PATCH', `/users/${adminUser.id}`, {
          token: adminToken,
          body: { role: 'STAFF' },
        });
        eq('[9] admin self role change -> 422', 422, selfRolePatch.status);
        eq(
          '[9b] error code CANNOT_CHANGE_OWN_ROLE',
          'CANNOT_CHANGE_OWN_ROLE',
          selfRolePatch.body.error?.code,
        );

        // [10] STAFF patch -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffPatch = await request(base, 'PATCH', `/users/${targetId}`, {
          token: staffToken,
          body: { nama: 'Staff Forbidden Update' },
        });
        eq('[10] STAFF PATCH -> 403', 403, staffPatch.status);
        eq('[10b] error code FORBIDDEN', 'FORBIDDEN', staffPatch.body.error?.code);

        // [11] no token -> 401 MISSING_TOKEN
        const noTokenPatch = await request(base, 'PATCH', `/users/${targetId}`, {
          body: { nama: 'No Token Update' },
        });
        eq('[11] PATCH no token -> 401', 401, noTokenPatch.status);
        eq('[11b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenPatch.body.error?.code);

        // [12] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-patch-must-${ts}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Admin Must Change Patch',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustPatch = await request(base, 'PATCH', `/users/${targetId}`, {
          token: mustToken,
          body: { nama: 'Blocked By Must Change' },
        });
        eq('[12] mustChangePassword PATCH -> 403', 403, mustPatch.status);
        eq(
          '[12b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustPatch.body.error?.code,
        );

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
