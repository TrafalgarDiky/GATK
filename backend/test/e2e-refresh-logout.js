/**
 * test/e2e-refresh-logout.js
 *
 * Final E2E Step 2.4.3 -- full refresh + logout flow (stateless JWT).
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-refresh-logout.js
 */
import 'dotenv/config';
import jwt from 'jsonwebtoken';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { verifyAccessToken } from '../src/utils/jwt.js';
import { env } from '../src/config/env.js';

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

async function main() {
  const app = createApp();

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        // [1] Login admin -> access + refresh
        const loginRes = await request(base, 'POST', '/auth/login', {
          body: { email: 'admin@gatk.dev', password: 'Admin123!' },
        });
        eq('[1] POST /auth/login -> 200', 200, loginRes.status);
        const accessToken = loginRes.body.data?.tokens?.accessToken;
        const refreshToken = loginRes.body.data?.tokens?.refreshToken;
        total++;
        if (typeof accessToken === 'string' && typeof refreshToken === 'string') {
          ok('[1b] login returns access + refresh tokens');
          pass++;
        } else {
          fail('[1b] login returns access + refresh tokens', '(missing)');
        }

        // [2] Refresh valid -> 200 + access baru
        const refreshRes = await request(base, 'POST', '/auth/refresh', {
          body: { refreshToken },
        });
        eq('[2] POST /auth/refresh valid -> 200', 200, refreshRes.status);
        const newAccessToken = refreshRes.body.data?.accessToken;
        total++;
        if (typeof newAccessToken === 'string' && refreshRes.body.data?.refreshToken === undefined) {
          ok('[2b] refresh returns accessToken only (no rotation)');
          pass++;
        } else {
          fail('[2b] refresh returns accessToken only (no rotation)');
        }

        // [3] GET /auth/me pakai access baru -> 200
        const meRes = await request(base, 'GET', '/auth/me', { token: newAccessToken });
        eq('[3] GET /auth/me (new access) -> 200', 200, meRes.status, `email=${meRes.body.data?.email}`);
        eq(
          '[3b] /auth/me sub matches admin',
          loginRes.body.data?.user?.id,
          meRes.body.data?.id,
        );

        verifyAccessToken(newAccessToken);

        // [4] Logout -> 200
        const logoutRes = await request(base, 'POST', '/auth/logout', { token: newAccessToken });
        eq('[4] POST /auth/logout -> 200', 200, logoutRes.status, `msg=${logoutRes.body.message}`);
        eq('[4b] logout message', 'Logout berhasil.', logoutRes.body.message);

        // [5] Refresh lagi pakai refresh lama -> EXPECTED 200 (stateless logout)
        const refreshAfterLogout = await request(base, 'POST', '/auth/refresh', {
          body: { refreshToken },
        });
        eq(
          '[5] POST /auth/refresh after logout -> 200 (stateless expected)',
          200,
          refreshAfterLogout.status,
          'NOT a bug -- server does not revoke refresh token',
        );
        total++;
        if (typeof refreshAfterLogout.body.data?.accessToken === 'string') {
          ok('[5b] refresh-after-logout still returns accessToken');
          pass++;
        } else {
          fail('[5b] refresh-after-logout still returns accessToken');
        }

        // [6] Invalid refresh token -> 401 INVALID_TOKEN
        const invalidRes = await request(base, 'POST', '/auth/refresh', {
          body: { refreshToken: 'not-a-valid-jwt' },
        });
        eq('[6] POST /auth/refresh invalid -> 401', 401, invalidRes.status, `code=${invalidRes.body.error?.code}`);
        eq('[6b] error code INVALID_TOKEN', 'INVALID_TOKEN', invalidRes.body.error?.code);

        // [7] Expired refresh token -> 401 TOKEN_EXPIRED
        const expiredToken = jwt.sign(
          { sub: loginRes.body.data.user.id, role: loginRes.body.data.user.role },
          env.JWT_REFRESH_SECRET,
          { algorithm: 'HS256', expiresIn: '-1s', issuer: 'gatk-api' },
        );
        const expiredRes = await request(base, 'POST', '/auth/refresh', {
          body: { refreshToken: expiredToken },
        });
        eq('[7] POST /auth/refresh expired -> 401', 401, expiredRes.status, `code=${expiredRes.body.error?.code}`);
        eq('[7b] error code TOKEN_EXPIRED', 'TOKEN_EXPIRED', expiredRes.body.error?.code);

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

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
