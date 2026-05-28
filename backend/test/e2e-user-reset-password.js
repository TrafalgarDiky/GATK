/**
 * test/e2e-user-reset-password.js
 *
 * E2E Step 3.2.6 -- POST /users/:id/reset-password via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-user-reset-password.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword, comparePassword } from '../src/utils/password.js';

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

        const staffEmail = `e2e-reset-staff-${ts}@gatk.dev`;
        cleanupEmails.push(staffEmail);
        const oldPlainPassword = 'OldStaffPass1';
        const staffUser = await prisma.user.create({
          data: {
            nama: 'E2E Reset Target Staff',
            email: staffEmail,
            divisi: 'HR',
            passwordHash: await hashPassword(oldPlainPassword),
            role: 'STAFF',
            statusAkun: 'AKTIF',
            mustChangePassword: false,
          },
        });
        const oldHash = staffUser.passwordHash;

        total++;
        if (staffUser.id) {
          ok('[setup] target STAFF user created for reset tests');
          pass++;
        } else {
          fail('[setup] target STAFF user created for reset tests', '(missing id)');
        }

        // [1] reset STAFF success -> 200
        const resetRes = await request(base, 'POST', `/users/${staffUser.id}/reset-password`, {
          token: adminToken,
          body: {},
        });
        eq('[1] ADMIN reset STAFF password -> 200', 200, resetRes.status);
        eq(
          '[1b] reset message',
          'Password user berhasil direset.',
          resetRes.body.message,
        );

        const tempPassword = resetRes.body.data?.tempPassword;

        // [2] tempPassword length 8
        eq('[2] tempPassword length 8', 8, tempPassword?.length);

        // [3] bcrypt hash updated in DB
        const dbAfterReset = await prisma.user.findUnique({ where: { id: staffUser.id } });
        const hashMatchesTemp = await comparePassword(tempPassword, dbAfterReset.passwordHash);
        total++;
        if (hashMatchesTemp && dbAfterReset.passwordHash !== oldHash) {
          ok('[3] bcrypt hash updated in DB');
          pass++;
        } else {
          fail('[3] bcrypt hash updated in DB', '(hash mismatch or unchanged)');
        }

        // [4] mustChangePassword=true
        eq('[4] mustChangePassword=true', true, dbAfterReset?.mustChangePassword);

        // [5] login old password gagal
        const oldLogin = await request(base, 'POST', '/auth/login', {
          body: { email: staffEmail, password: oldPlainPassword },
        });
        eq('[5] login old password fails', 401, oldLogin.status);

        // [6] login temp password berhasil
        const tempLoginToken = await login(base, staffEmail, tempPassword);
        total++;
        if (tempLoginToken) {
          ok('[6] login temp password succeeds');
          pass++;
        } else {
          fail('[6] login temp password succeeds', '(missing token)');
        }

        // [7] invalid id -> 404 USER_NOT_FOUND
        const missingReset = await request(
          base,
          'POST',
          '/users/clxxxxxxxxxxxxxxxxxxxxxxxxx/reset-password',
          { token: adminToken, body: {} },
        );
        eq('[7] invalid id reset -> 404', 404, missingReset.status);
        eq(
          '[7b] error code USER_NOT_FOUND',
          'USER_NOT_FOUND',
          missingReset.body.error?.code,
        );

        // [8] STAFF access -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffReset = await request(base, 'POST', `/users/${staffUser.id}/reset-password`, {
          token: staffToken,
          body: {},
        });
        eq('[8] STAFF reset -> 403', 403, staffReset.status);
        eq('[8b] error code FORBIDDEN', 'FORBIDDEN', staffReset.body.error?.code);

        // [9] no token -> 401 MISSING_TOKEN
        const noTokenReset = await request(base, 'POST', `/users/${staffUser.id}/reset-password`, {
          body: {},
        });
        eq('[9] reset no token -> 401', 401, noTokenReset.status);
        eq('[9b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenReset.body.error?.code);

        // [10] mustChangePassword actor -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-reset-must-${ts}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Admin Must Change Reset',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustReset = await request(base, 'POST', `/users/${staffUser.id}/reset-password`, {
          token: mustToken,
          body: {},
        });
        eq('[10] mustChangePassword actor reset -> 403', 403, mustReset.status);
        eq(
          '[10b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustReset.body.error?.code,
        );

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

        await prisma.user.deleteMany({ where: { email: { in: cleanupEmails } } });
        await prisma.user.delete({ where: { id: staffUser.id } }).catch(() => {});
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
