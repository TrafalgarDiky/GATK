/**
 * test/e2e-permintaan-approve-reject.js
 *
 * E2E Step 4.4 -- POST /permintaan/:id/approve & /reject via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-permintaan-approve-reject.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { createApp } from '../src/app.js';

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
  const createdPermintaanIds = [];
  let stokRestore = null;

  await new Promise((resolve, reject) => {
    const server = app.listen(0, async () => {
      const base = `http://localhost:${server.address().port}/api/v1`;
      console.log(`[server] ${base}\n`);

      try {
        const staffToken = await login(base, 'staff@gatk.dev', 'Staff123!');
        const adminToken = await login(base, 'admin@gatk.dev', 'Admin123!');

        const staffUser = await prisma.user.findUnique({
          where: { email: 'staff@gatk.dev' },
        });
        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });
        total++;
        if (staffToken && adminToken && staffUser && barang) {
          ok('[setup] tokens + seed ready');
          pass++;
        } else {
          fail('[setup] tokens + seed ready', '(missing)');
        }

        if (!staffToken || !barang) {
          throw new Error('Setup gagal -- abort test');
        }

        const jumlahApprove = 2;
        const stokBefore = barang.stok;

        const createRes = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: { items: [{ barangId: barang.id, jumlahDiminta: jumlahApprove }] },
        });
        const approveId = createRes.body.data?.id;
        createdPermintaanIds.push(approveId);

        await request(base, 'POST', `/permintaan/${approveId}/lock`, {
          token: adminToken,
        });

        const approveRes = await request(base, 'POST', `/permintaan/${approveId}/approve`, {
          token: adminToken,
        });

        eq('[1] approve -> 200', 200, approveRes.status);
        eq('[1b] status DISETUJUI_ADMIN', 'DISETUJUI_ADMIN', approveRes.body.data?.statusAdmin);
        eq('[1c] tugas created', 'MENUNGGU', approveRes.body.data?.tugas?.statusTugas);
        eq('[1d] lokasi snapshot divisi staff', 'HR', approveRes.body.data?.tugas?.lokasiTujuan);

        const barangAfter = await prisma.barang.findUnique({
          where: { id: barang.id },
        });
        eq('[1e] stok berkurang', stokBefore - jumlahApprove, barangAfter?.stok);
        stokRestore = { barangId: barang.id, stok: stokBefore };

        const logs = await prisma.logStok.findMany({
          where: {
            referensiId: approveId,
            jenis: 'PERMINTAAN_DISETUJUI',
          },
        });
        eq('[1f] log_stok per item', 1, logs.length);
        eq('[1g] log perubahan negatif', -jumlahApprove, logs[0]?.perubahan);

        // [2] approve tanpa lock -> 422
        const create2 = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: { items: [{ barangId: barang.id, jumlahDiminta: 1 }] },
        });
        const noLockId = create2.body.data?.id;
        createdPermintaanIds.push(noLockId);

        const noLockApprove = await request(base, 'POST', `/permintaan/${noLockId}/approve`, {
          token: adminToken,
        });
        eq('[2] approve without lock -> 422', 422, noLockApprove.status);
        eq(
          '[2b] PERMINTAAN_NOT_LOCKED',
          'PERMINTAAN_NOT_LOCKED',
          noLockApprove.body.error?.code,
        );

        // [3] reject happy path
        const create3 = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: { items: [{ barangId: barang.id, jumlahDiminta: 1 }] },
        });
        const rejectId = create3.body.data?.id;
        createdPermintaanIds.push(rejectId);

        await request(base, 'POST', `/permintaan/${rejectId}/lock`, { token: adminToken });

        const rejectRes = await request(base, 'POST', `/permintaan/${rejectId}/reject`, {
          token: adminToken,
          body: { catatanAdmin: 'Stok tidak mencukupi untuk kebutuhan divisi' },
        });
        eq('[3] reject -> 200', 200, rejectRes.status);
        eq('[3b] status DITOLAK_ADMIN', 'DITOLAK_ADMIN', rejectRes.body.data?.statusAdmin);
        eq(
          '[3c] catatan tersimpan',
          'Stok tidak mencukupi untuk kebutuhan divisi',
          rejectRes.body.data?.catatanAdmin,
        );

        // [4] reject catatan pendek -> 422
        const create4 = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: { items: [{ barangId: barang.id, jumlahDiminta: 1 }] },
        });
        const shortRejectId = create4.body.data?.id;
        createdPermintaanIds.push(shortRejectId);

        await request(base, 'POST', `/permintaan/${shortRejectId}/lock`, {
          token: adminToken,
        });

        const shortRes = await request(base, 'POST', `/permintaan/${shortRejectId}/reject`, {
          token: adminToken,
          body: { catatanAdmin: 'nope' },
        });
        eq('[4] reject short catatan -> 422', 422, shortRes.status);

        // [5] approve stok tidak cukup -> 409
        const create5 = await request(base, 'POST', '/permintaan', {
          token: staffToken,
          body: { items: [{ barangId: barang.id, jumlahDiminta: 1 }] },
        });
        const stockFailId = create5.body.data?.id;
        createdPermintaanIds.push(stockFailId);

        await prisma.barang.update({
          where: { id: barang.id },
          data: { stok: 0 },
        });

        await request(base, 'POST', `/permintaan/${stockFailId}/lock`, {
          token: adminToken,
        });

        const stockFailRes = await request(
          base,
          'POST',
          `/permintaan/${stockFailId}/approve`,
          { token: adminToken },
        );
        eq('[5] approve insufficient stock -> 409', 409, stockFailRes.status);
        eq(
          '[5b] INSUFFICIENT_STOCK',
          'INSUFFICIENT_STOCK',
          stockFailRes.body.error?.code,
        );

        console.log(`\n=== ${pass}/${total} passed ===`);
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        if (stokRestore) {
          await prisma.barang
            .update({
              where: { id: stokRestore.barangId },
              data: { stok: stokRestore.stok },
            })
            .catch(() => {});
        }

        for (const id of createdPermintaanIds) {
          if (id) {
            await prisma.permintaan.delete({ where: { id } }).catch(() => {});
          }
        }

        server.close();
        await prisma.$disconnect();
      }
    });
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
