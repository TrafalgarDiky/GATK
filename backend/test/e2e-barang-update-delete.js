/**
 * test/e2e-barang-update-delete.js
 *
 * E2E Step 3.1.3b -- PATCH & DELETE /barang/:id via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-barang-update-delete.js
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
  const cleanupEmails = [];
  const cleanupKodes = [];
  let permintaanId = null;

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

        const kodePatch = `ATK-UPD-${suffix}`;
        cleanupKodes.push(kodePatch);
        const createRes = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang: kodePatch,
            namaBarang: 'Barang E2E Update',
            satuan: 'pcs',
            stokMinimum: 2,
          },
        });
        const barangId = createRes.body.data?.id;
        total++;
        if (barangId) {
          ok('[setup] barang created for PATCH tests');
          pass++;
        } else {
          fail('[setup] barang created for PATCH tests', '(missing id)');
        }

        // [1] ADMIN update nama -> 200
        const patchNama = await request(base, 'PATCH', `/barang/${barangId}`, {
          token: adminToken,
          body: { namaBarang: 'Barang Nama Diupdate' },
        });
        eq('[1] ADMIN PATCH nama -> 200', 200, patchNama.status);
        eq('[1b] response nama updated', 'Barang Nama Diupdate', patchNama.body.data?.namaBarang);
        const dbAfterNama = await prisma.barang.findUnique({ where: { id: barangId } });
        eq('[1c] DB nama persisted', 'Barang Nama Diupdate', dbAfterNama?.namaBarang);

        // [2] update stokMinimum -> 200
        const patchMin = await request(base, 'PATCH', `/barang/${barangId}`, {
          token: adminToken,
          body: { stokMinimum: 8 },
        });
        eq('[2] PATCH stokMinimum -> 200', 200, patchMin.status);
        eq('[2b] response stokMinimum updated', 8, patchMin.body.data?.stokMinimum);
        const dbAfterMin = await prisma.barang.findUnique({ where: { id: barangId } });
        eq('[2c] DB stokMinimum persisted', 8, dbAfterMin?.stokMinimum);

        // [3] empty body -> 422 VALIDATION_ERROR
        const emptyPatch = await request(base, 'PATCH', `/barang/${barangId}`, {
          token: adminToken,
          body: {},
        });
        eq('[3] PATCH empty body -> 422', 422, emptyPatch.status);
        eq('[3b] error code VALIDATION_ERROR', 'VALIDATION_ERROR', emptyPatch.body.error?.code);

        // [4] STAFF update -> 403 FORBIDDEN
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const staffPatch = await request(base, 'PATCH', `/barang/${barangId}`, {
          token: staffToken,
          body: { namaBarang: 'Staff Forbidden Update' },
        });
        eq('[4] STAFF PATCH -> 403', 403, staffPatch.status);
        eq('[4b] error code FORBIDDEN', 'FORBIDDEN', staffPatch.body.error?.code);

        // [5] not found -> 404 BARANG_NOT_FOUND
        const notFoundPatch = await request(base, 'PATCH', '/barang/clxxxxxxxxxxxxxxxxxxxxxxxxx', {
          token: adminToken,
          body: { namaBarang: 'Tidak Ada' },
        });
        eq('[5] PATCH not found -> 404', 404, notFoundPatch.status);
        eq('[5b] error code BARANG_NOT_FOUND', 'BARANG_NOT_FOUND', notFoundPatch.body.error?.code);

        // [6] mustChangePassword=true -> 403 PASSWORD_CHANGE_REQUIRED
        const mustEmail = `e2e-ud-must-${suffix}@gatk.dev`;
        cleanupEmails.push(mustEmail);
        await prisma.user.create({
          data: {
            nama: 'E2E UD Must Change',
            email: mustEmail,
            divisi: 'IT',
            passwordHash: await hashPassword('InitPass1'),
            role: 'ADMIN',
            statusAkun: 'AKTIF',
            mustChangePassword: true,
          },
        });
        const mustToken = await login(base, mustEmail, 'InitPass1');
        const mustPatch = await request(base, 'PATCH', `/barang/${barangId}`, {
          token: mustToken,
          body: { namaBarang: 'Must Change Blocked' },
        });
        eq('[6] mustChangePassword PATCH -> 403', 403, mustPatch.status);
        eq(
          '[6b] error code PASSWORD_CHANGE_REQUIRED',
          'PASSWORD_CHANGE_REQUIRED',
          mustPatch.body.error?.code,
        );

        // [7] ADMIN delete unused -> 200
        const kodeDelete = `ATK-DEL-${suffix}`;
        cleanupKodes.push(kodeDelete);
        const createDel = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang: kodeDelete,
            namaBarang: 'Barang Untuk Delete',
            satuan: 'box',
          },
        });
        const deleteId = createDel.body.data?.id;
        const deleteRes = await request(base, 'DELETE', `/barang/${deleteId}`, { token: adminToken });
        eq('[7] ADMIN DELETE unused -> 200', 200, deleteRes.status);
        eq('[7b] delete message', 'Barang berhasil dihapus.', deleteRes.body.message);
        const dbDeleted = await prisma.barang.findUnique({ where: { id: deleteId } });
        eq('[7c] DB barang removed', null, dbDeleted);
        cleanupKodes.pop();

        // [8] delete missing -> 404 BARANG_NOT_FOUND
        const missingDel = await request(base, 'DELETE', '/barang/clxxxxxxxxxxxxxxxxxxxxxxxxx', {
          token: adminToken,
        });
        eq('[8] DELETE missing -> 404', 404, missingDel.status);
        eq('[8b] error code BARANG_NOT_FOUND', 'BARANG_NOT_FOUND', missingDel.body.error?.code);

        // [9] delete referenced -> 409 BARANG_IN_USE
        const kodeRef = `ATK-REF-${suffix}`;
        cleanupKodes.push(kodeRef);
        const createRef = await request(base, 'POST', '/barang', {
          token: adminToken,
          body: {
            kodeBarang: kodeRef,
            namaBarang: 'Barang Referenced',
            satuan: 'pcs',
          },
        });
        const refId = createRef.body.data?.id;
        const staff = await prisma.user.findUnique({ where: { email: 'staff@gatk.dev' } });
        const permintaan = await prisma.permintaan.create({
          data: {
            kodePermintaan: `PR-UD-${suffix}`,
            pemintaId: staff.id,
          },
        });
        permintaanId = permintaan.id;
        await prisma.permintaanItem.create({
          data: {
            permintaanId: permintaan.id,
            barangId: refId,
            jumlahDiminta: 1,
          },
        });
        const refDel = await request(base, 'DELETE', `/barang/${refId}`, { token: adminToken });
        eq('[9] DELETE referenced -> 409', 409, refDel.status);
        eq('[9b] error code BARANG_IN_USE', 'BARANG_IN_USE', refDel.body.error?.code);
        const dbStillThere = await prisma.barang.findUnique({ where: { id: refId } });
        eq('[9c] referenced barang still in DB', refId, dbStillThere?.id);

        // [10] STAFF delete -> 403 FORBIDDEN
        const staffDel = await request(base, 'DELETE', `/barang/${barangId}`, { token: staffToken });
        eq('[10] STAFF DELETE -> 403', 403, staffDel.status);
        eq('[10b] error code FORBIDDEN', 'FORBIDDEN', staffDel.body.error?.code);

        // [11] no token -> 401 MISSING_TOKEN
        const noTokenDel = await request(base, 'DELETE', `/barang/${barangId}`);
        eq('[11] DELETE no token -> 401', 401, noTokenDel.status);
        eq('[11b] error code MISSING_TOKEN', 'MISSING_TOKEN', noTokenDel.body.error?.code);

        console.log(`\n=== TOTAL: ${pass}/${total} PASS ===`);

        if (permintaanId) {
          await prisma.permintaan.delete({ where: { id: permintaanId } });
        }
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
