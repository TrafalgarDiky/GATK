/**
 * test/e2e-user-verify-reject.js
 *
 * E2E Step 3.2.2 -- POST /users/:id/verify & POST /users/:id/reject via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-user-verify-reject.js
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

async function createPendingUser({ email, role = 'STAFF', statusAkun = 'BELUM_VERIFIKASI' }) {
  return prisma.user.create({
    data: {
      nama: 'E2E Pending User',
      email,
      divisi: 'HR',
      passwordHash: await hashPassword('Pending123'),
      role,
      statusAkun,
      mustChangePassword: false,
    },
  });
}

async function main() {
  const app = createApp();
  const cleanupEmails = [];
  const ts = Date.now();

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

        // VERIFY -- [1] pending STAFF -> 200
        const verifyEmail = `e2e-verify-${ts}@gatk.dev`;
        cleanupEmails.push(verifyEmail);
        const pendingStaff = await createPendingUser({ email: verifyEmail });

        const verifyRes = await request(base, 'POST', `/users/${pendingStaff.id}/verify`, {
          token: adminToken,
        });
        eq('[1] verify BELUM_VERIFIKASI STAFF -> 200', 200, verifyRes.status);
        eq('[1b] response statusAkun AKTIF', 'AKTIF', verifyRes.body.data?.statusAkun);

        // [2] DB status jadi AKTIF
        const verifiedDb = await prisma.user.findUnique({ where: { id: pendingStaff.id } });
        eq('[2] DB statusAkun AKTIF', 'AKTIF', verifiedDb?.statusAkun);

        // [3] verify already AKTIF -> 422
        const verifyAgainRes = await request(base, 'POST', `/users/${pendingStaff.id}/verify`, {
          token: adminToken,
        });
        eq('[3] verify already AKTIF -> 422', 422, verifyAgainRes.status);
        eq(
          '[3b] error code INVALID_STATUS_TRANSITION',
          'INVALID_STATUS_TRANSITION',
          verifyAgainRes.body.error?.code,
        );

        // [4] verify non-STAFF -> 422
        const nonStaffEmail = `e2e-verify-petugas-${ts}@gatk.dev`;
        cleanupEmails.push(nonStaffEmail);
        const pendingPetugas = await createPendingUser({
          email: nonStaffEmail,
          role: 'PETUGAS',
        });
        const verifyNonStaffRes = await request(
          base,
          'POST',
          `/users/${pendingPetugas.id}/verify`,
          { token: adminToken },
        );
        eq('[4] verify non-STAFF -> 422', 422, verifyNonStaffRes.status);
        eq(
          '[4b] error code INVALID_STATUS_TRANSITION',
          'INVALID_STATUS_TRANSITION',
          verifyNonStaffRes.body.error?.code,
        );

        // [5] verify invalid id -> 404
        const verifyMissingRes = await request(
          base,
          'POST',
          '/users/clxxxxxxxxxxxxxxxxxxxxxxxxx/verify',
          { token: adminToken },
        );
        eq('[5] verify invalid id -> 404', 404, verifyMissingRes.status);
        eq('[5b] error code USER_NOT_FOUND', 'USER_NOT_FOUND', verifyMissingRes.body.error?.code);

        // REJECT -- [6] reject BELUM_VERIFIKASI -> 200
        const rejectEmail = `e2e-reject-${ts}@gatk.dev`;
        cleanupEmails.push(rejectEmail);
        const pendingReject = await createPendingUser({ email: rejectEmail });

        const rejectRes = await request(base, 'POST', `/users/${pendingReject.id}/reject`, {
          token: adminToken,
        });
        eq('[6] reject BELUM_VERIFIKASI -> 200', 200, rejectRes.status);
        eq('[6b] response statusAkun DITOLAK', 'DITOLAK', rejectRes.body.data?.statusAkun);

        // [7] DB status jadi DITOLAK
        const rejectedDb = await prisma.user.findUnique({ where: { id: pendingReject.id } });
        eq('[7] DB statusAkun DITOLAK', 'DITOLAK', rejectedDb?.statusAkun);

        // [8] reject already DITOLAK -> 422
        const rejectAgainRes = await request(base, 'POST', `/users/${pendingReject.id}/reject`, {
          token: adminToken,
        });
        eq('[8] reject already DITOLAK -> 422', 422, rejectAgainRes.status);
        eq(
          '[8b] error code INVALID_STATUS_TRANSITION',
          'INVALID_STATUS_TRANSITION',
          rejectAgainRes.body.error?.code,
        );

        // SECURITY -- [9] STAFF -> 403
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffVerifyRes = await request(base, 'POST', `/users/${pendingStaff.id}/verify`, {
          token: staffToken,
        });
        eq('[9] STAFF verify -> 403', 403, staffVerifyRes.status);
        eq('[9b] error code FORBIDDEN', 'FORBIDDEN', staffVerifyRes.body.error?.code);

        // [10] no token -> 401
        const noTokenRes = await request(base, 'POST', `/users/${pendingStaff.id}/verify`);
        eq('[10] verify no token -> 401', 401, noTokenRes.status);
        eq('[10b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [11] mustChangePassword=true -> 403
        const mustEmail = `e2e-user-must-verify-${ts}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E Admin Must Change Verify',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustRes = await request(base, 'POST', `/users/${pendingStaff.id}/verify`, {
          token: mustToken,
        });
        eq('[11] mustChangePassword verify -> 403', 403, mustRes.status);
        eq(
          '[11b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustRes.body.error?.code,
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
