/**
 * test/e2e-user-create.js
 *
 * E2E Step 3.2.3 -- POST /users via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-user-create.js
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

        const staffEmail = `e2e-create-staff-${ts}@gatk.dev`;
        cleanupEmails.push(staffEmail);

        // [1] ADMIN create STAFF -> 201
        const staffRes = await request(base, 'POST', '/users', {
          token: adminToken,
          body: {
            nama: 'E2E Created Staff',
            email: staffEmail,
            divisi: 'HR',
            role: 'STAFF',
          },
        });
        eq('[1] ADMIN create STAFF -> 201', 201, staffRes.status);
        eq('[1b] role STAFF', 'STAFF', staffRes.body.data?.user?.role);

        const petugasEmail = `e2e-create-petugas-${ts}@gatk.dev`;
        cleanupEmails.push(petugasEmail);

        // [2] ADMIN create PETUGAS -> 201
        const petugasRes = await request(base, 'POST', '/users', {
          token: adminToken,
          body: {
            nama: 'E2E Created Petugas',
            email: petugasEmail,
            divisi: 'GA',
            role: 'PETUGAS',
          },
        });
        eq('[2] ADMIN create PETUGAS -> 201', 201, petugasRes.status);
        eq('[2b] role PETUGAS', 'PETUGAS', petugasRes.body.data?.user?.role);

        // [3] statusAkun === AKTIF
        eq('[3] statusAkun AKTIF (STAFF)', 'AKTIF', staffRes.body.data?.user?.statusAkun);
        eq('[3b] statusAkun AKTIF (PETUGAS)', 'AKTIF', petugasRes.body.data?.user?.statusAkun);

        // [4] mustChangePassword === true
        eq('[4] mustChangePassword true (STAFF)', true, staffRes.body.data?.user?.mustChangePassword);
        eq(
          '[4b] mustChangePassword true (PETUGAS)',
          true,
          petugasRes.body.data?.user?.mustChangePassword,
        );

        // [5] tempPassword exists
        total++;
        const staffTemp = staffRes.body.data?.tempPassword;
        if (typeof staffTemp === 'string' && staffTemp.length === 8) {
          ok('[5] tempPassword exists (8 chars)');
          pass++;
        } else {
          fail('[5] tempPassword exists (8 chars)', `(got ${staffTemp})`);
        }

        // [6] bcrypt compare(tempPassword, passwordHash) -> true
        const staffDb = await prisma.user.findUnique({ where: { email: staffEmail } });
        const passwordMatch = await comparePassword(staffTemp, staffDb.passwordHash);
        eq('[6] bcrypt compare tempPassword -> true', true, passwordMatch);

        // [7] role ADMIN rejected -> 422 VALIDATION_ERROR
        const adminRoleRes = await request(base, 'POST', '/users', {
          token: adminToken,
          body: {
            nama: 'Forbidden Admin Role',
            email: `e2e-create-admin-${ts}@gatk.dev`,
            divisi: 'IT',
            role: 'ADMIN',
          },
        });
        eq('[7] role ADMIN -> 422', 422, adminRoleRes.status);
        eq('[7b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', adminRoleRes.body.error?.code);

        // [8] duplicate email -> 409 DUPLICATE_ENTRY
        const dupRes = await request(base, 'POST', '/users', {
          token: adminToken,
          body: {
            nama: 'Duplicate Email User',
            email: staffEmail,
            divisi: 'Finance',
            role: 'STAFF',
          },
        });
        eq('[8] duplicate email -> 409', 409, dupRes.status);
        eq('[8b] error code DUPLICATE_ENTRY', 'DUPLICATE_ENTRY', dupRes.body.error?.code);

        // [9] STAFF create -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffForbiddenRes = await request(base, 'POST', '/users', {
          token: staffToken,
          body: {
            nama: 'Staff Forbidden Create',
            email: `e2e-create-forbidden-${ts}@gatk.dev`,
            divisi: 'HR',
            role: 'STAFF',
          },
        });
        eq('[9] STAFF create -> 403', 403, staffForbiddenRes.status);
        eq('[9b] error code FORBIDDEN', 'FORBIDDEN', staffForbiddenRes.body.error?.code);

        // [10] no token -> 401 MISSING_TOKEN
        const noTokenRes = await request(base, 'POST', '/users', {
          body: {
            nama: 'No Token User',
            email: `e2e-create-notoken-${ts}@gatk.dev`,
            divisi: 'HR',
            role: 'STAFF',
          },
        });
        eq('[10] no token -> 401', 401, noTokenRes.status);
        eq('[10b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [11] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-create-must-${ts}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Admin Must Change Create',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'POST', '/users', {
          token: mustToken,
          body: {
            nama: 'Blocked By Must Change',
            email: `e2e-create-blocked-${ts}@gatk.dev`,
            divisi: 'HR',
            role: 'STAFF',
          },
        });
        eq('[11] mustChangePassword create -> 403', 403, mustRes.status);
        eq(
          '[11b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
        );

        // bonus: passwordHash tidak muncul di response
        total++;
        if (
          staffRes.body.data?.user &&
          !Object.prototype.hasOwnProperty.call(staffRes.body.data.user, 'passwordHash')
        ) {
          ok('[extra] passwordHash absent from response.user');
          pass++;
        } else {
          fail('[extra] passwordHash absent from response.user');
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
