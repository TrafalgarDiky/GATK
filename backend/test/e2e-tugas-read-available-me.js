/**
 * test/e2e-tugas-read-available-me.js
 *
 * E2E Step 5.1a -- GET /tugas/available & GET /tugas/me via HTTP.
 *
 * Cara run (dari folder backend/):
 *   node test/e2e-tugas-read-available-me.js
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

async function approvePermintaan(base, staffToken, adminToken, barangId, jumlah) {
  const createRes = await request(base, 'POST', '/permintaan', {
    token: staffToken,
    body: { items: [{ barangId, jumlahDiminta: jumlah }] },
  });

  const permintaanId = createRes.body.data?.id;
  await request(base, 'POST', `/permintaan/${permintaanId}/lock`, {
    token: adminToken,
  });
  await request(base, 'POST', `/permintaan/${permintaanId}/approve`, {
    token: adminToken,
  });

  const tugas = await prisma.tugasPetugas.findUnique({
    where: { permintaanId },
  });

  return { permintaanId, tugasId: tugas?.id, kode: createRes.body.data?.kodePermintaan };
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
        const petugasToken = await login(base, 'petugas@gatk.dev', 'Petugas123!');

        const petugasUser = await prisma.user.findUnique({
          where: { email: 'petugas@gatk.dev' },
        });
        const barang = await prisma.barang.findUnique({
          where: { kodeBarang: 'ATK-001' },
        });

        total++;
        if (petugasToken && staffToken && adminToken && petugasUser && barang) {
          ok('[setup] tokens + seed ready');
          pass++;
        } else {
          fail('[setup] tokens + seed ready', '(missing)');
        }

        if (!petugasToken || !barang) {
          throw new Error('Setup gagal -- abort test');
        }

        const stokBefore = barang.stok;
        const jumlah = 1;

        const approved = await approvePermintaan(
          base,
          staffToken,
          adminToken,
          barang.id,
          jumlah,
        );
        createdPermintaanIds.push(approved.permintaanId);
        stokRestore = { barangId: barang.id, stok: stokBefore };

        // [1] GET available -> contains approved tugas
        const availRes = await request(base, 'GET', '/tugas/available', {
          token: petugasToken,
        });
        eq('[1] GET /tugas/available -> 200', 200, availRes.status);
        eq('[1b] meta.total >= 1', true, (availRes.body.data?.meta?.total ?? 0) >= 1);

        const availItem = (availRes.body.data?.items ?? []).find(
          (row) => row.id === approved.tugasId,
        );
        total++;
        if (availItem) {
          ok('[1c] available lists approved tugas');
          pass++;
        } else {
          fail('[1c] available lists approved tugas', '(not found)');
        }

        eq('[1d] status MENUNGGU', 'MENUNGGU', availItem?.statusTugas);
        eq('[1e] petugasId null', null, availItem?.petugasId);
        eq('[1f] has permintaan summary', approved.kode, availItem?.permintaan?.kodePermintaan);

        // [2] GET me -> assign one tugas aktif via DB
        await prisma.tugasPetugas.update({
          where: { id: approved.tugasId },
          data: {
            petugasId: petugasUser.id,
            statusTugas: 'DIAMBIL',
          },
        });

        const meRes = await request(base, 'GET', '/tugas/me', {
          token: petugasToken,
        });
        eq('[2] GET /tugas/me -> 200', 200, meRes.status);
        eq('[2b] meta.total >= 1', true, (meRes.body.data?.meta?.total ?? 0) >= 1);

        const meItem = (meRes.body.data?.items ?? []).find(
          (row) => row.id === approved.tugasId,
        );
        eq('[2c] me lists taken tugas', approved.tugasId, meItem?.id);
        eq('[2d] status DIAMBIL', 'DIAMBIL', meItem?.statusTugas);

        // [3] STAFF forbidden
        const staffRes = await request(base, 'GET', '/tugas/available', {
          token: staffToken,
        });
        eq('[3] STAFF GET available -> 403', 403, staffRes.status);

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
          await prisma.permintaan.delete({ where: { id } }).catch(() => {});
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
