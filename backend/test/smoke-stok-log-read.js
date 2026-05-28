/**
 * Smoke test Step 3.3.5 -- listStokLogSchema + listStokLog().
 * Run: node test/smoke-stok-log-read.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { listStokLogSchema } from '../src/validators/stok.schema.js';
import {
  listStokLog,
  restockBarang,
  penyesuaianStok,
  toSafeLogStok,
} from '../src/services/stok.service.js';
import { createBarang } from '../src/services/barang.service.js';

const PADW = 58;
const ok = (n) => console.log(`  PASS  ${n.padEnd(PADW)}`);
const fail = (n, msg) => console.log(`  FAIL  ${n.padEnd(PADW)} ${msg}`);

let pass = 0;
let total = 0;

function assert(name, condition, msg = '') {
  total++;
  if (condition) {
    ok(name);
    pass++;
  } else {
    fail(name, msg);
  }
}

async function main() {
  console.log('[smoke] Step 3.3.5 -- listStokLogSchema + listStokLog\n');

  const suffix = Date.now();
  const kodeTest = `ATK-LOG-${suffix}`;
  /** @type {string | null} */
  let barangId = null;

  try {
    const admin = await prisma.user.findUnique({ where: { email: 'admin@gatk.dev' } });
    assert('seed admin exists', admin !== null);
    if (!admin) {
      console.log(`\n[result] ${pass}/${total} passed`);
      process.exit(1);
    }
    const adminId = admin.id;

    const barang = await createBarang({
      kodeBarang: kodeTest,
      namaBarang: 'Barang Log Smoke',
      satuan: 'pcs',
      stok: 10,
      stokMinimum: 2,
    });
    barangId = barang.id;

    const tanggal = new Date('2026-05-20T08:00:00.000Z');
    await restockBarang(adminId, {
      barangId,
      jumlahMasuk: 5,
      sumber: 'Pembelian smoke log',
      tanggal,
    });
    await penyesuaianStok(adminId, {
      barangId,
      perubahan: -2,
      keterangan: 'Koreksi smoke log',
    });

    // [1] schema defaults
    const defaults = listStokLogSchema.parse({});
    assert('schema defaults page=1 limit=10', defaults.page === 1 && defaults.limit === 10);

    // [2] schema rejects limit > 100
    let limitRejected = false;
    try {
      listStokLogSchema.parse({ limit: '101' });
    } catch {
      limitRejected = true;
    }
    assert('schema rejects limit > 100', limitRejected);

    // [3] schema rejects from > to
    let rangeRejected = false;
    try {
      listStokLogSchema.parse({
        from: '2026-05-21T00:00:00.000Z',
        to: '2026-05-20T00:00:00.000Z',
      });
    } catch {
      rangeRejected = true;
    }
    assert('schema rejects from > to', rangeRejected);

    // [4] list all for barang -> total 2, sorted desc
    const allForBarang = await listStokLog(
      listStokLogSchema.parse({ barangId, limit: 10 }),
    );
    assert('list barangId filter total=2', allForBarang.meta.total === 2);
    assert('list returns data array length 2', allForBarang.data.length === 2);
    assert(
      'list sorted createdAt DESC',
      allForBarang.data[0].createdAt >= allForBarang.data[1].createdAt,
    );
    assert(
      'toSafeLogStok keys on list item',
      Object.keys(toSafeLogStok(allForBarang.data[0])).includes('jenis'),
    );

    // [5] filter jenis RESTOCK
    const restockOnly = await listStokLog(
      listStokLogSchema.parse({ barangId, jenis: 'RESTOCK' }),
    );
    assert('filter jenis RESTOCK total=1', restockOnly.meta.total === 1);
    assert('filter jenis RESTOCK item jenis', restockOnly.data[0]?.jenis === 'RESTOCK');

    // [6] filter jenis PENYESUAIAN
    const adjOnly = await listStokLog(
      listStokLogSchema.parse({ barangId, jenis: 'PENYESUAIAN' }),
    );
    assert('filter jenis PENYESUAIAN total=1', adjOnly.meta.total === 1);
    assert('filter jenis PENYESUAIAN item jenis', adjOnly.data[0]?.jenis === 'PENYESUAIAN');

    // [7] pagination limit=1 page=1
    const page1 = await listStokLog(listStokLogSchema.parse({ barangId, page: 1, limit: 1 }));
    assert('pagination page1 data length=1', page1.data.length === 1);
    assert('pagination page1 totalPages=2', page1.meta.totalPages === 2);

    const page2 = await listStokLog(listStokLogSchema.parse({ barangId, page: 2, limit: 1 }));
    assert('pagination page2 data length=1', page2.data.length === 1);
    assert(
      'pagination page1/page2 different ids',
      page1.data[0].id !== page2.data[0].id,
    );

    // [8] empty result for unknown barangId still valid
    const empty = await listStokLog(
      listStokLogSchema.parse({ barangId: 'clxxxxxxxxxxxxxxxxxxxxxxxxx' }),
    );
    assert('unknown barangId returns total=0', empty.meta.total === 0);
    assert('unknown barangId returns empty data', empty.data.length === 0);

    console.log(`\n[result] ${pass}/${total} passed`);
  } finally {
    if (barangId) {
      await prisma.logStok.deleteMany({ where: { barangId } });
      await prisma.stokMasuk.deleteMany({ where: { barangId } });
      await prisma.barang.deleteMany({ where: { id: barangId } });
    }
    await prisma.$disconnect();
  }

  process.exit(pass === total ? 0 : 1);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
