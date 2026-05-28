/**
 * Smoke test Step 3.1.1a -- listBarangSchema + barang service (read-only).
 * Run: node test/smoke-barang-service.js
 */
import 'dotenv/config';
import prisma from '../src/config/prisma.js';
import { listBarangSchema } from '../src/validators/barang.schema.js';
import { listBarang, getBarangById, toSafeBarang } from '../src/services/barang.service.js';
import { AppError } from '../src/utils/app-error.js';

const PADW = 62;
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
  console.log('[smoke] Step 3.1.1a -- listBarang + getBarangById\n');

  const parsedDefaults = listBarangSchema.parse({});
  assert('listBarangSchema defaults page=1 limit=10', parsedDefaults.page === 1 && parsedDefaults.limit === 10);
  assert('listBarangSchema lowStock default false', parsedDefaults.lowStock === false);

  const parsedLow = listBarangSchema.parse({ lowStock: 'true', search: '  pulpen  ' });
  assert('listBarangSchema lowStock true from string', parsedLow.lowStock === true);
  assert('listBarangSchema search trimmed', parsedLow.search === 'pulpen');

  let limitRejected = false;
  try {
    listBarangSchema.parse({ limit: '999' });
  } catch {
    limitRejected = true;
  }
  assert('listBarangSchema rejects limit > 50', limitRejected);

  const listAll = await listBarang({ page: 1, limit: 10, lowStock: false });
  assert('listBarang returns data array', Array.isArray(listAll.data));
  assert('listBarang meta.total >= 5 (seed)', listAll.meta.total >= 5, `total=${listAll.meta.total}`);
  assert('listBarang meta has totalPages', typeof listAll.meta.totalPages === 'number');

  const first = listAll.data[0];
  assert('listBarang item has kodeBarang', typeof first?.kodeBarang === 'string');
  const safeKeys = Object.keys(toSafeBarang(first)).sort();
  const expectedKeys = [
    'createdAt',
    'deskripsi',
    'gambarUrl',
    'id',
    'kodeBarang',
    'namaBarang',
    'satuan',
    'stok',
    'stokMinimum',
    'updatedAt',
  ].sort();
  assert(
    'toSafeBarang matches whitelist keys',
    JSON.stringify(safeKeys) === JSON.stringify(expectedKeys),
  );

  const searchRes = await listBarang({ page: 1, limit: 10, search: 'ATK-001', lowStock: false });
  assert('listBarang search ATK-001 finds 1 row', searchRes.data.length === 1 && searchRes.data[0].kodeBarang === 'ATK-001');

  const lowRes = await listBarang({ page: 1, limit: 50, lowStock: true });
  assert(
    'listBarang lowStock filter stok <= stokMinimum',
    lowRes.data.every((b) => b.stok <= b.stokMinimum),
    `count=${lowRes.data.length}`,
  );

  const detail = await getBarangById(first.id);
  assert('getBarangById returns same id', detail.id === first.id);

  try {
    await getBarangById('clxxxxxxxxxxxxxxxxxxxxxxxxx');
    assert('getBarangById missing -> BARANG_NOT_FOUND', false, 'no throw');
  } catch (err) {
    assert(
      'getBarangById missing -> BARANG_NOT_FOUND',
      err instanceof AppError && err.code === 'BARANG_NOT_FOUND',
    );
  }

  console.log(`\n[result] ${pass}/${total} passed`);
  await prisma.$disconnect();
  process.exit(pass === total ? 0 : 1);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
