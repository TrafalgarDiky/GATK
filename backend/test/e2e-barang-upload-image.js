/**
 * test/e2e-barang-upload-image.js
 *
 * E2E Step 3.1.5 -- POST /barang/:id/image via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-barang-upload-image.js
 */
import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';

import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';

const PNG_1x1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z5/BfwAJ/wPB/7W6/wAAAABJRU5ErkJggg==',
  'base64',
);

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

async function requestJson(base, method, pathName, { body, token } = {}) {
  const res = await fetch(`${base}${pathName}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

async function uploadImage(base, barangId, { token, buffer, filename = 'test.png', mimeType = 'image/png' } = {}) {
  const form = new FormData();
  if (buffer !== undefined) {
    form.append('image', new Blob([buffer], { type: mimeType }), filename);
  }

  const res = await fetch(`${base}/barang/${barangId}/image`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: form,
  });
  return { status: res.status, body: await res.json() };
}

async function login(base, email, password) {
  const res = await requestJson(base, 'POST', '/auth/login', {
    body: { email, password },
  });
  return res.body.data?.tokens?.accessToken;
}

async function fileExists(relativePath) {
  try {
    await fs.access(path.join(process.cwd(), env.UPLOAD_DIR, relativePath));
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const app = createApp();
  const suffix = Date.now();
  const kode = `ATK-IMG-${suffix}`;
  let barangId = null;
  const uploadedPaths = [];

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

        const createRes = await requestJson(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang: kode,
            namaBarang: 'Barang Upload Image',
            satuan: 'pcs',
          },
        });
        barangId = createRes.body.data?.id;
        total++;
        if (barangId) {
          ok('[setup] barang created for upload tests');
          pass++;
        } else {
          fail('[setup] barang created for upload tests', '(missing id)');
        }

        // [1] ADMIN upload png -> 200 + gambarUrl updated
        const upload1 = await uploadImage(base, barangId, {
          token: adminToken,
          buffer: PNG_1x1,
        });
        eq('[1] ADMIN upload png -> 200', 200, upload1.status);
        const gambarUrl1 = upload1.body.data?.gambarUrl;
        total++;
        if (typeof gambarUrl1 === 'string' && gambarUrl1.startsWith('items/')) {
          ok('[1b] gambarUrl relative path items/...');
          pass++;
        } else {
          fail('[1b] gambarUrl relative path items/...', gambarUrl1);
        }
        uploadedPaths.push(gambarUrl1);

        // [2] file tersimpan di uploads/items
        eq('[2] file exists on disk', true, await fileExists(gambarUrl1));

        // [3] upload ulang -> gambar lama terhapus best effort
        await new Promise((r) => setTimeout(r, 5));
        const upload2 = await uploadImage(base, barangId, {
          token: adminToken,
          buffer: PNG_1x1,
          filename: 'test2.png',
        });
        eq('[3] re-upload -> 200', 200, upload2.status);
        const gambarUrl2 = upload2.body.data?.gambarUrl;
        total++;
        if (gambarUrl2 && gambarUrl2 !== gambarUrl1) {
          ok('[3b] gambarUrl changed on re-upload');
          pass++;
        } else {
          fail('[3b] gambarUrl changed on re-upload');
        }
        eq('[3c] old file removed best effort', false, await fileExists(gambarUrl1));
        eq('[3d] new file exists on disk', true, await fileExists(gambarUrl2));
        uploadedPaths.push(gambarUrl2);

        // [4] STAFF -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffRes = await uploadImage(base, barangId, {
          token: staffToken,
          buffer: PNG_1x1,
        });
        eq('[4] STAFF upload -> 403', 403, staffRes.status);
        eq('[4b] error code FORBIDDEN', 'FORBIDDEN', staffRes.body.error?.code);

        // [5] no token -> 401 MISSING_TOKEN
        const noTokenRes = await uploadImage(base, barangId, { buffer: PNG_1x1 });
        eq('[5] no token -> 401', 401, noTokenRes.status);
        eq('[5b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenRes.body.error?.code);

        // [6] invalid mime (.txt) -> 422 VALIDATION_ERROR
        const invalidMime = await uploadImage(base, barangId, {
          token: adminToken,
          buffer: Buffer.from('bukan gambar'),
          filename: 'test.txt',
          mimeType: 'text/plain',
        });
        eq('[6] invalid mime -> 422', 422, invalidMime.status);
        eq('[6b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', invalidMime.body.error?.code);

        // [7] too large -> 413 PAYLOAD_TOO_LARGE
        const bigBuffer = Buffer.alloc(env.UPLOAD_MAX_SIZE + 1, 0);
        const tooLarge = await uploadImage(base, barangId, {
          token: adminToken,
          buffer: bigBuffer,
          filename: 'big.png',
          mimeType: 'image/png',
        });
        eq('[7] too large -> 413', 413, tooLarge.status);
        eq('[7b] error code PAYLOAD_TOO_LARGE', 'PAYLOAD_TOO_LARGE', tooLarge.body.error?.code);

        // [8] missing file -> 422 VALIDATION_ERROR
        const missingFile = await uploadImage(base, barangId, { token: adminToken });
        eq('[8] missing file -> 422', 422, missingFile.status);
        eq('[8b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', missingFile.body.error?.code);

        // [9] barang not found -> 404 BARANG_NOT_FOUND
        const notFound = await uploadImage(base, 'clxxxxxxxxxxxxxxxxxxxxxxxxx', {
          token: adminToken,
          buffer: PNG_1x1,
        });
        eq('[9] barang not found -> 404', 404, notFound.status);
        eq('[9b] error code BARANG_NOT_FOUND', 'BARANG_NOT_FOUND', notFound.body.error?.code);

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

        for (const rel of uploadedPaths) {
          try {
            await fs.unlink(path.join(process.cwd(), env.UPLOAD_DIR, rel));
          } catch {
            // ignore
          }
        }
        await prisma.barang.deleteMany({ where: { kodeBarang: kode } });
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
