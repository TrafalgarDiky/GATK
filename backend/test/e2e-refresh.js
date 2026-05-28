/**
 * test/e2e-refresh.js
 *
 * E2E smoke test Step 2.4.1b -- POST /auth/refresh via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-refresh.js
 */
import 'dotenv/config';
import jwt from 'jsonwebtoken';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { hashPassword } from '../src/utils/password.js';
import { verifyAccessToken } from '../src/utils/jwt.js';
import { env } from '../src/config/env.js';

const PADW = 62;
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

async function request(base, method, path, { body } = {}) {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

async function main() {
  const app = createApp();

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      const cleanupEmails = [];

      try {
        // --- [1] refresh valid -> 200 + accessToken baru ---
        const loginRes = await request(base, 'POST', '/auth/login', {
          body: { email: 'admin@gatk.dev', password: 'Admin123!' },
        });
        eq('[1] login admin -> 200', 200, loginRes.status);
        const refreshToken = loginRes.body.data?.tokens?.refreshToken;
        total++;
        if (typeof refreshToken === 'string' && refreshToken.length > 20) {
          ok('[1b] refreshToken from login');
          pass++;
        } else {
          fail('[1b] refreshToken from login', '(missing)');
        }

        const refreshRes = await request(base, 'POST', '/auth/refresh', {
          body: { refreshToken },
        });
        eq('[2] refresh valid -> 200', 200, refreshRes.status, `code=${refreshRes.body.success}`);
        const newAccess = refreshRes.body.data?.accessToken;
        total++;
        if (typeof newAccess === 'string' && refreshRes.body.data?.refreshToken === undefined) {
          ok('[2b] response has accessToken only (no rotation)');
          pass++;
        } else {
          fail('[2b] response has accessToken only (no rotation)', JSON.stringify(refreshRes.body.data));
        }

        const decoded = verifyAccessToken(newAccess);
        eq('[2c] new accessToken sub matches admin', loginRes.body.data?.user?.id, decoded.sub);

        // --- [3] body kosong -> 422 VALIDATION_ERROR ---
        const emptyRes = await request(base, 'POST', '/auth/refresh', { body: {} });
        eq('[3] empty body -> 422', 422, emptyRes.status, `code=${emptyRes.body.error?.code}`);
        eq('[3b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', emptyRes.body.error?.code);

        // --- [4] token random -> 401 INVALID_TOKEN ---
        const invalidRes = await request(base, 'POST', '/auth/refresh', {
          body: { refreshToken: 'not-a-valid-jwt' },
        });
        eq('[4] random token -> 401', 401, invalidRes.status, `code=${invalidRes.body.error?.code}`);
        eq('[4b] error code INVALID_TOKEN', 'INVALID_TOKEN', invalidRes.body.error?.code);

        // --- [5] token expired -> 401 TOKEN_EXPIRED ---
        const expiredToken = jwt.sign(
          { sub: loginRes.body.data.user.id, role: loginRes.body.data.user.role },
          env.JWT_REFRESH_SECRET,
          { algorithm: 'HS256', expiresIn: '-1s', issuer: 'gatk-api' },
        );
        const expiredRes = await request(base, 'POST', '/auth/refresh', {
          body: { refreshToken: expiredToken },
        });
        eq('[5] expired token -> 401', 401, expiredRes.status, `code=${expiredRes.body.error?.code}`);
        eq('[5b] error code TOKEN_EXPIRED', 'TOKEN_EXPIRED', expiredRes.body.error?.code);

        // --- [6] user non-AKTIF -> 403 mirror login ---
        const pendingEmail = `e2e-refresh-pending-${Date.now()}@gatk.dev`;
        cleanupEmails.push(pendingEmail);
        const pendingUser = await prisma.user.create({
          data: {
            nama: 'E2E Refresh Pending',
            email: pendingEmail,
            divisi: 'HR',
            passwordHash: await hashPassword('Pending123'),
            role: 'STAFF',
            statusAkun: 'BELUM_VERIFIKASI',
            mustChangePassword: false,
          },
        });
        const pendingRefresh = jwt.sign(
          { sub: pendingUser.id, role: pendingUser.role },
          env.JWT_REFRESH_SECRET,
          { algorithm: 'HS256', expiresIn: '7d', issuer: 'gatk-api' },
        );
        const inactiveRes = await request(base, 'POST', '/auth/refresh', {
          body: { refreshToken: pendingRefresh },
        });
        eq(
          '[6] BELUM_VERIFIKASI refresh -> 403',
          403,
          inactiveRes.status,
          `code=${inactiveRes.body.error?.code}`,
        );
        eq(
          '[6b] error code ACCOUNT_NOT_ACTIVE',
          'ACCOUNT_NOT_ACTIVE',
          inactiveRes.body.error?.code,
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
