/**
 * Smoke test Step 3.1.2a -- createBarangSchema + createBarang().
 * Run: node test/smoke-create-barang.js
 */
import 'dotenv/config';
import { Prisma } from '@prisma/client';
import prisma from '../src/config/prisma.js';
import { createBarangSchema } from '../src/validators/barang.schema.js';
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
  console.log('[smoke] Step 3.1.2a -- createBarangSchema + createBarang\n');

  const suffix = Date.now();
  const kodeHappy = `ATK-SMOKE-${suffix}`;
  const createdKodes = [kodeHappy];

  try {
    // [1] happy path create
    const payload = createBarangSchema.parse({
      kodeBarang: kodeHappy,
      namaBarang: 'Barang Smoke Test',
      deskripsi: '  Deskripsi uji  ',
      satuan: ' pcs ',
      stok: 12,
      stokMinimum: 2,
    });
    const created = await createBarang(payload);
    assert('happy path create returns id', typeof created.id === 'string');
    assert('happy path stok persisted', created.stok === 12);
    assert('happy path satuan trimmed', created.satuan === 'pcs');
    assert('happy path deskripsi trimmed', created.deskripsi === 'Deskripsi uji');

    // [2] default stok=0
    const kodeDefault = `ATK-DEF-${suffix}`;
    createdKodes.push(kodeDefault);
    const defaults = createBarangSchema.parse({
      kodeBarang: kodeDefault,
      namaBarang: 'Barang Default Stok',
      satuan: 'box',
    });
    assert('schema default stok=0', defaults.stok === 0);
    assert('schema default stokMinimum=0', defaults.stokMinimum === 0);
    const createdDefault = await createBarang(defaults);
    assert('create default stok=0 in DB', createdDefault.stok === 0);
    assert('create default stokMinimum=0 in DB', createdDefault.stokMinimum === 0);

    // [3] kodeBarang lowercase -> uppercase in DB
    const kodeLower = `atk-low-${suffix}`;
    createdKodes.push(kodeLower.toUpperCase());
    const lowerPayload = createBarangSchema.parse({
      kodeBarang: kodeLower,
      namaBarang: 'Barang Kode Lower',
      satuan: 'rim',
      stok: 1,
    });
    assert('schema normalizes kode uppercase', lowerPayload.kodeBarang === kodeLower.toUpperCase());
    const createdLower = await createBarang(lowerPayload);
    assert('DB stores kode uppercase', createdLower.kodeBarang === kodeLower.toUpperCase());

    // [4] duplicate kodeBarang -> P2002
    let duplicateThrew = false;
    try {
      await createBarang(payload);
    } catch (err) {
      duplicateThrew =
        err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002';
    }
    assert('duplicate kodeBarang throws P2002', duplicateThrew);

    // [5] stok negatif -> validation fail
    let negativeRejected = false;
    try {
      createBarangSchema.parse({
        kodeBarang: `ATK-NEG-${suffix}`,
        namaBarang: 'Barang Negatif',
        satuan: 'pcs',
        stok: -1,
      });
    } catch {
      negativeRejected = true;
    }
    assert('stok negatif rejected by schema', negativeRejected);

    // [6] nama terlalu pendek -> validation fail
    let shortNameRejected = false;
    try {
      createBarangSchema.parse({
        kodeBarang: `ATK-SH-${suffix}`,
        namaBarang: 'AB',
        satuan: 'pcs',
      });
    } catch {
      shortNameRejected = true;
    }
    assert('nama terlalu pendek rejected by schema', shortNameRejected);

    console.log(`\n[result] ${pass}/${total} passed`);
  } finally {
    await prisma.barang.deleteMany({
      where: { kodeBarang: { in: createdKodes } },
    });
    await prisma.$disconnect();
  }

  process.exit(pass === total ? 0 : 1);
}

main().catch(async (err) => {
  console.error(err);
  await prisma.$disconnect();
  process.exit(1);
});
