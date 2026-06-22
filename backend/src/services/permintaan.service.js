/**
 * src/services/permintaan.service.js
 *
 * Business logic workflow permintaan (Phase 4).
 * Controller hanya jadi tukang oper HTTP <-> service.
 *
 * Konvensi error:
 *   - Validasi query/body -> Zod di controller, service ASUMSI input bersih.
 *   - Operational error   -> throw AppError (ditangkap error-handler.js).
 *   - DB constraint       -> biarkan Prisma error bubble (P2002/P2003 dst).
 */

import prisma from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import { notifyPetugasTugusBaru } from './fcm.service.js';

/** TTL lock review admin — 15 menit (locked L1). */
export const PERMINTAAN_LOCK_TTL_MS = 15 * 60 * 1000;

// =============================================================
// Internal helpers -- response shaping
// =============================================================

/**
 * Shape aman header permintaan untuk response API.
 *
 * @param {import('@prisma/client').Permintaan} record
 * @param {{ items?: ReturnType<typeof toSafePermintaanItem>[] }} [options]
 */
export function toSafePermintaan(record, options = {}) {
  if (!record) return null;

  const safe = {
    id: record.id,
    kodePermintaan: record.kodePermintaan,
    pemintaId: record.pemintaId,
    statusAdmin: record.statusAdmin,
    approvedBy: record.approvedBy,
    approvedAt: record.approvedAt,
    catatanAdmin: record.catatanAdmin,
    assignedAdminId: record.assignedAdminId,
    lockedAt: record.lockedAt,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };

  if (options.items !== undefined) {
    safe.items = options.items;
  }

  return safe;
}

/**
 * Shape aman baris permintaan_item (+ ringkasan barang opsional).
 *
 * @param {import('@prisma/client').PermintaanItem} record
 * @param {Pick<import('@prisma/client').Barang, 'id' | 'kodeBarang' | 'namaBarang' | 'satuan'> | null} [barang]
 */
export function toSafePermintaanItem(record, barang = null) {
  if (!record) return null;

  const safe = {
    id: record.id,
    permintaanId: record.permintaanId,
    barangId: record.barangId,
    jumlahDiminta: record.jumlahDiminta,
    createdAt: record.createdAt,
  };

  if (barang) {
    safe.barang = {
      id: barang.id,
      kodeBarang: barang.kodeBarang,
      namaBarang: barang.namaBarang,
      satuan: barang.satuan,
    };
  }

  return safe;
}

/**
 * Ringkasan peminta untuk list/detail (whitelist).
 *
 * @param {Pick<import('@prisma/client').User, 'id' | 'nama' | 'divisi'> | null} peminta
 */
export function toSafePemintaSummary(peminta) {
  if (!peminta) return null;

  return {
    id: peminta.id,
    nama: peminta.nama,
    divisi: peminta.divisi,
  };
}

/**
 * Header permintaan untuk list (+ ringkasan peminta opsional).
 *
 * @param {import('@prisma/client').Permintaan} record
 * @param {Pick<import('@prisma/client').User, 'id' | 'nama' | 'divisi'> | null} [peminta]
 */
export function toSafePermintaanListItem(record, peminta = null, itemCount = null) {
  const safe = toSafePermintaan(record);

  if (peminta) {
    safe.peminta = toSafePemintaSummary(peminta);
  }

  if (itemCount !== null) {
    safe.itemCount = itemCount;
  }

  return safe;
}

/**
 * Map baris item Prisma (include barang) ke response safe.
 *
 * @param {Array<import('@prisma/client').PermintaanItem & { barang?: import('@prisma/client').Barang | null }>} items
 */
function mapItemsToSafe(items) {
  return items.map((item) => {
    const { barang, ...row } = item;
    return toSafePermintaanItem(
      row,
      barang
        ? {
            id: barang.id,
            kodeBarang: barang.kodeBarang,
            namaBarang: barang.namaBarang,
            satuan: barang.satuan,
          }
        : null,
    );
  });
}

/**
 * Meta pagination standar Phase 4 (mirror barang/users).
 *
 * @param {{ page: number, limit: number, total: number }} params
 */
function buildListMeta({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: total === 0 ? 0 : Math.ceil(total / limit),
  };
}

/**
 * WHERE clause untuk list permintaan.
 *
 * @param {{ search?: string, status?: import('@prisma/client').StatusAdmin, pemintaId?: string }} filters
 * @returns {import('@prisma/client').Prisma.PermintaanWhereInput}
 */
function buildListWhere({ search, status, pemintaId }) {
  /** @type {import('@prisma/client').Prisma.PermintaanWhereInput[]} */
  const andClauses = [];

  if (pemintaId) {
    andClauses.push({ pemintaId });
  }

  if (status) {
    andClauses.push({ statusAdmin: status });
  }

  if (search) {
    andClauses.push({
      OR: [
        { kodePermintaan: { contains: search, mode: 'insensitive' } },
        { peminta: { nama: { contains: search, mode: 'insensitive' } } },
      ],
    });
  }

  return andClauses.length > 0 ? { AND: andClauses } : {};
}

// =============================================================
// Internal helpers -- admin lock (Step 4.3)
// =============================================================

/**
 * Cek apakah lock masih aktif (assignedAdmin + lockedAt + belum lewat TTL).
 *
 * @param {{ assignedAdminId: string | null, lockedAt: Date | null }} permintaan
 */
export function isPermintaanLockActive(permintaan) {
  if (!permintaan.assignedAdminId || !permintaan.lockedAt) {
    return false;
  }

  return Date.now() - permintaan.lockedAt.getTime() < PERMINTAAN_LOCK_TTL_MS;
}

/**
 * Ambil record permintaan minimum untuk operasi lock/cancel/approve.
 *
 * @param {string} permintaanId
 */
async function findPermintaanForMutation(permintaanId) {
  return prisma.permintaan.findUnique({
    where: { id: permintaanId },
    select: {
      id: true,
      kodePermintaan: true,
      statusAdmin: true,
      assignedAdminId: true,
      lockedAt: true,
    },
  });
}

/**
 * Pastikan permintaan ada dan masih MENUNGGU_ADMIN.
 *
 * @param {Awaited<ReturnType<typeof findPermintaanForMutation>>} permintaan
 */
function assertPermintaanPendingAdmin(permintaan) {
  if (!permintaan) {
    throw new AppError('PERMINTAAN_NOT_FOUND', 'Permintaan tidak ditemukan', 404);
  }

  if (permintaan.statusAdmin !== 'MENUNGGU_ADMIN') {
    throw new AppError(
      'INVALID_STATUS_TRANSITION',
      'Operasi hanya untuk permintaan berstatus MENUNGGU_ADMIN',
      422,
    );
  }
}

/**
 * Pastikan admin memegang lock aktif sebelum approve/reject (L2 + L3).
 *
 * @param {{ assignedAdminId: string | null, lockedAt: Date | null }} permintaan
 * @param {string} adminId
 */
function assertAdminHoldsActiveLock(permintaan, adminId) {
  if (!permintaan.assignedAdminId || !permintaan.lockedAt) {
    throw new AppError(
      'PERMINTAAN_NOT_LOCKED',
      'Permintaan harus di-lock sebelum diproses',
      422,
    );
  }

  if (!isPermintaanLockActive(permintaan)) {
    throw new AppError(
      'PERMINTAAN_LOCK_EXPIRED',
      'Lock sudah kedaluwarsa, lock ulang terlebih dahulu',
      422,
    );
  }

  if (permintaan.assignedAdminId !== adminId) {
    throw new AppError(
      'FORBIDDEN',
      'Hanya admin yang memegang lock yang boleh memproses permintaan',
      403,
    );
  }
}

/**
 * Shape ringkas tugas hasil approve (whitelist).
 *
 * @param {import('@prisma/client').TugasPetugas} tugas
 */
export function toSafeTugasSummary(tugas) {
  if (!tugas) return null;

  return {
    id: tugas.id,
    permintaanId: tugas.permintaanId,
    petugasId: tugas.petugasId,
    petugasNama: tugas.petugas?.nama ?? null,
    lokasiTujuan: tugas.lokasiTujuan,
    statusTugas: tugas.statusTugas,
    dibuatOtomatis: tugas.dibuatOtomatis,
    createdAt: tugas.createdAt,
  };
}

/**
 * Load permintaan lengkap untuk response setelah approve/reject.
 *
 * @param {import('@prisma/client').Prisma.TransactionClient | typeof prisma} db
 * @param {string} permintaanId
 */
async function loadPermintaanDetailForResponse(db, permintaanId) {
  const permintaan = await db.permintaan.findUnique({
    where: { id: permintaanId },
    include: {
      peminta: {
        select: { id: true, nama: true, divisi: true },
      },
      items: {
        orderBy: { createdAt: 'asc' },
        include: {
          barang: {
            select: {
              id: true,
              kodeBarang: true,
              namaBarang: true,
              satuan: true,
            },
          },
        },
      },
      tugas: true,
    },
  });

  if (!permintaan) {
    throw new AppError('PERMINTAAN_NOT_FOUND', 'Permintaan tidak ditemukan', 404);
  }

  const { peminta, items, tugas, ...header } = permintaan;
  const safe = toSafePermintaan(header, { items: mapItemsToSafe(items) });
  safe.peminta = toSafePemintaSummary(peminta);

  if (tugas) {
    safe.tugas = toSafeTugasSummary(tugas);
  }

  return safe;
}

// =============================================================
// Internal helpers -- kode permintaan (L8)
// =============================================================

/**
 * Generate kode permintaan unik: PR-{YYYY}-{seq 3 digit}.
 * Seq dihitung dari kode tertinggi tahun berjalan (bukan count row).
 *
 * @param {import('@prisma/client').Prisma.TransactionClient} tx
 * @returns {Promise<string>}
 */
async function generateKodePermintaan(tx) {
  const year = new Date().getUTCFullYear();
  const prefix = `PR-${year}-`;

  const latest = await tx.permintaan.findFirst({
    where: { kodePermintaan: { startsWith: prefix } },
    orderBy: { kodePermintaan: 'desc' },
    select: { kodePermintaan: true },
  });

  let seq = 1;

  if (latest) {
    const match = latest.kodePermintaan.match(/^PR-\d{4}-(\d{3})$/);
    if (match) {
      seq = Number.parseInt(match[1], 10) + 1;
    }
  }

  if (seq > 999) {
    throw new AppError(
      'PERMINTAAN_CODE_EXHAUSTED',
      `Kuota kode permintaan tahun ${year} habis`,
      500,
    );
  }

  return `${prefix}${String(seq).padStart(3, '0')}`;
}

/**
 * Validasi semua barang ada & stok cukup untuk jumlah diminta (soft check saat create).
 *
 * @param {import('@prisma/client').Prisma.TransactionClient} tx
 * @param {{ barangId: string, jumlahDiminta: number }[]} items
 * @returns {Promise<Map<string, import('@prisma/client').Barang>>}
 */
async function loadAndValidateBarangForCreate(tx, items) {
  const barangIds = items.map((item) => item.barangId);

  const barangRows = await tx.barang.findMany({
    where: { id: { in: barangIds } },
  });

  const barangById = new Map(barangRows.map((row) => [row.id, row]));

  for (const item of items) {
    const barang = barangById.get(item.barangId);

    if (!barang) {
      throw new AppError('BARANG_NOT_FOUND', 'Barang tidak ditemukan', 404);
    }

    if (item.jumlahDiminta > barang.stok) {
      throw new AppError(
        'INSUFFICIENT_STOCK',
        `Stok ${barang.namaBarang} tidak mencukupi (diminta ${item.jumlahDiminta}, tersedia ${barang.stok})`,
        409,
      );
    }
  }

  return barangById;
}

// =============================================================
// Public API -- Create (Step 4.1a)
// =============================================================

/**
 * Buat permintaan ATK baru oleh staff.
 *
 * Flow locked:
 *   1. validasi barang exists + stok cukup (belum kurangi stok)
 *   2. generate kode PR-YYYY-NNN
 *   3. insert permintaan (status MENUNGGU_ADMIN) + items
 *
 * @param {string} pemintaId - req.user.id dari route layer (STAFF)
 * @param {{ items: { barangId: string, jumlahDiminta: number }[] }} data
 * @returns {Promise<NonNullable<ReturnType<typeof toSafePermintaan>>>}
 */
export async function createPermintaan(pemintaId, data) {
  return prisma.$transaction(async (tx) => {
    const barangById = await loadAndValidateBarangForCreate(tx, data.items);
    const kodePermintaan = await generateKodePermintaan(tx);

    const permintaan = await tx.permintaan.create({
      data: {
        kodePermintaan,
        pemintaId,
        statusAdmin: 'MENUNGGU_ADMIN',
        items: {
          create: data.items.map((item) => ({
            barangId: item.barangId,
            jumlahDiminta: item.jumlahDiminta,
          })),
        },
      },
      include: {
        items: {
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    const safeItems = permintaan.items.map((item) =>
      toSafePermintaanItem(item, barangById.get(item.barangId) ?? null),
    );

    return toSafePermintaan(permintaan, { items: safeItems });
  });
}

// =============================================================
// Public API -- Read (Step 4.1b)
// =============================================================

/**
 * List permintaan dengan pagination.
 *
 * Scope locked:
 *   - STAFF: hanya permintaan milik sendiri (pemintaId = callerId)
 *   - ADMIN: semua + filter status/search
 *
 * @param {{
 *   page: number,
 *   limit: number,
 *   search?: string,
 *   status?: import('@prisma/client').StatusAdmin,
 * }} query
 * @param {{ callerId: string, role: 'STAFF' | 'ADMIN' | 'PETUGAS' }} scope
 */
export async function listPermintaan(query, scope) {
  const { page, limit, search, status } = query;
  const pemintaId = scope.role === 'STAFF' ? scope.callerId : undefined;
  const where = buildListWhere({ search, status, pemintaId });
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.permintaan.count({ where }),
    prisma.permintaan.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: {
        peminta: {
          select: { id: true, nama: true, divisi: true },
        },
        _count: { select: { items: true } },
        tugas: {
          select: { statusTugas: true },
        },
      },
    }),
  ]);

  return {
    items: rows.map((row) => {
      const { peminta, _count, tugas, ...permintaan } = row;
      const safe = toSafePermintaanListItem(permintaan, peminta, _count?.items ?? null);
      if (tugas) safe.tugasStatus = tugas.statusTugas;
      return safe;
    }),
    meta: buildListMeta({ page, limit, total }),
  };
}

/**
 * Detail permintaan by id (header + items + ringkasan peminta).
 *
 * Scope locked:
 *   - STAFF: hanya milik sendiri; selain itu 404 (tidak bocorkan ada/tidak)
 *   - ADMIN: semua
 *
 * @param {string} id
 * @param {{ callerId: string, role: 'STAFF' | 'ADMIN' | 'PETUGAS' }} scope
 * @returns {Promise<NonNullable<ReturnType<typeof toSafePermintaan>>>}
 * @throws {AppError} 404 PERMINTAAN_NOT_FOUND
 */
export async function getPermintaanById(id, scope) {
  const permintaan = await prisma.permintaan.findUnique({
    where: { id },
    include: {
      peminta: {
        select: { id: true, nama: true, divisi: true },
      },
      items: {
        orderBy: { createdAt: 'asc' },
        include: {
          barang: {
            select: {
              id: true,
              kodeBarang: true,
              namaBarang: true,
              satuan: true,
            },
          },
        },
      },
      tugas: {
        include: {
          petugas: { select: { id: true, nama: true } },
        },
      },
    },
  });

  if (
    !permintaan ||
    (scope.role === 'STAFF' && permintaan.pemintaId !== scope.callerId)
  ) {
    throw new AppError('PERMINTAAN_NOT_FOUND', 'Permintaan tidak ditemukan', 404);
  }

  const { peminta, items, tugas, ...header } = permintaan;
  const safe = toSafePermintaan(header, { items: mapItemsToSafe(items) });
  safe.peminta = toSafePemintaSummary(peminta);
  if (tugas) safe.tugas = toSafeTugasSummary(tugas);

  return safe;
}

// =============================================================
// Public API -- Cancel (Step 4.2)
// =============================================================

/**
 * Batalkan permintaan oleh staff pemilik.
 *
 * Flow locked:
 *   - hanya peminta (pemintaId = callerId)
 *   - hanya status MENUNGGU_ADMIN
 *   - hard delete header (permintaan_item ikut cascade)
 *
 * @param {string} permintaanId
 * @param {string} pemintaId - req.user.id (STAFF)
 * @returns {Promise<{ kodePermintaan: string }>}
 * @throws {AppError} 404 PERMINTAAN_NOT_FOUND
 * @throws {AppError} 422 INVALID_STATUS_TRANSITION
 */
export async function cancelPermintaan(permintaanId, pemintaId) {
  const permintaan = await prisma.permintaan.findUnique({
    where: { id: permintaanId },
    select: {
      id: true,
      kodePermintaan: true,
      pemintaId: true,
      statusAdmin: true,
    },
  });

  if (!permintaan || permintaan.pemintaId !== pemintaId) {
    throw new AppError('PERMINTAAN_NOT_FOUND', 'Permintaan tidak ditemukan', 404);
  }

  if (permintaan.statusAdmin !== 'MENUNGGU_ADMIN') {
    throw new AppError(
      'INVALID_STATUS_TRANSITION',
      'Permintaan hanya bisa dibatalkan saat status MENUNGGU_ADMIN',
      422,
    );
  }

  await prisma.permintaan.delete({
    where: { id: permintaanId },
  });

  return { kodePermintaan: permintaan.kodePermintaan };
}

// =============================================================
// Public API -- Lock / Unlock (Step 4.3)
// =============================================================

/**
 * Lock permintaan untuk review admin (cegah bentrok 2 admin).
 *
 * Flow locked:
 *   - hanya MENUNGGU_ADMIN
 *   - kalau lock aktif milik admin lain -> 409
 *   - kalau lock expired / kosong / milik sendiri -> set assignedAdminId + lockedAt (refresh TTL)
 *
 * @param {string} permintaanId
 * @param {string} adminId - req.user.id (ADMIN)
 * @returns {Promise<NonNullable<ReturnType<typeof toSafePermintaan>>>}
 */
export async function lockPermintaan(permintaanId, adminId) {
  const existing = await findPermintaanForMutation(permintaanId);
  assertPermintaanPendingAdmin(existing);

  if (
    isPermintaanLockActive(existing) &&
    existing.assignedAdminId !== adminId
  ) {
    throw new AppError(
      'PERMINTAAN_LOCKED_BY_OTHER',
      'Permintaan sedang di-review admin lain',
      409,
    );
  }

  const updated = await prisma.permintaan.update({
    where: { id: permintaanId },
    data: {
      assignedAdminId: adminId,
      lockedAt: new Date(),
    },
  });

  return toSafePermintaan(updated);
}

/**
 * Lepas lock permintaan.
 *
 * Flow locked (L4):
 *   - holder boleh unlock selama lock aktif
 *   - admin lain boleh unlock hanya jika lock sudah expired
 *   - tidak ada lock -> 422
 *
 * @param {string} permintaanId
 * @param {string} adminId - req.user.id (ADMIN)
 * @returns {Promise<NonNullable<ReturnType<typeof toSafePermintaan>>>}
 */
export async function unlockPermintaan(permintaanId, adminId) {
  const existing = await findPermintaanForMutation(permintaanId);
  assertPermintaanPendingAdmin(existing);

  if (!existing.assignedAdminId || !existing.lockedAt) {
    throw new AppError(
      'PERMINTAAN_NOT_LOCKED',
      'Permintaan tidak sedang di-lock',
      422,
    );
  }

  const lockActive = isPermintaanLockActive(existing);

  if (lockActive && existing.assignedAdminId !== adminId) {
    throw new AppError(
      'FORBIDDEN',
      'Hanya admin yang memegang lock yang boleh melepas lock',
      403,
    );
  }

  const updated = await prisma.permintaan.update({
    where: { id: permintaanId },
    data: {
      assignedAdminId: null,
      lockedAt: null,
    },
  });

  return toSafePermintaan(updated);
}

// =============================================================
// Public API -- Approve / Reject (Step 4.4)
// =============================================================

/**
 * Setujui permintaan — atomic 5 langkah (schema CATATAN STOK).
 *
 * Flow locked:
 *   1. wajib lock aktif milik admin yang sama
 *   2. re-validate stok per item di dalam transaction
 *   3. kurangi barang.stok + insert log_stok PERMINTAAN_DISETUJUI per item
 *   4. update permintaan -> DISETUJUI_ADMIN, clear lock
 *   5. create tugas_petugas (lokasiTujuan = snapshot divisi peminta)
 *
 * @param {string} permintaanId
 * @param {string} adminId
 */
export async function approvePermintaan(permintaanId, adminId) {
  // Ditangkap di dalam transaksi, dipakai untuk FCM setelah commit.
  let _kodePermintaan = permintaanId;
  let _lokasiTujuan = '-';

  await prisma.$transaction(async (tx) => {
    const permintaan = await tx.permintaan.findUnique({
      where: { id: permintaanId },
      include: {
        items: true,
        peminta: { select: { divisi: true } },
      },
    });

    assertPermintaanPendingAdmin(permintaan);
    assertAdminHoldsActiveLock(permintaan, adminId);

    _kodePermintaan = permintaan.kodePermintaan;
    _lokasiTujuan = permintaan.peminta.divisi;

    for (const item of permintaan.items) {
      const barang = await tx.barang.findUnique({
        where: { id: item.barangId },
        select: { id: true, namaBarang: true, stok: true },
      });

      if (!barang) {
        throw new AppError('BARANG_NOT_FOUND', 'Barang tidak ditemukan', 404);
      }

      if (item.jumlahDiminta > barang.stok) {
        throw new AppError(
          'INSUFFICIENT_STOCK',
          `Stok ${barang.namaBarang} tidak mencukupi (diminta ${item.jumlahDiminta}, tersedia ${barang.stok})`,
          409,
        );
      }

      await tx.barang.update({
        where: { id: item.barangId },
        data: { stok: barang.stok - item.jumlahDiminta },
      });

      await tx.logStok.create({
        data: {
          barangId: item.barangId,
          perubahan: -item.jumlahDiminta,
          stokSesudah: barang.stok - item.jumlahDiminta,
          jenis: 'PERMINTAAN_DISETUJUI',
          referensiId: permintaan.id,
          keterangan: `Permintaan ${permintaan.kodePermintaan} disetujui`,
          adminId,
        },
      });
    }

    const approvedAt = new Date();

    await tx.permintaan.update({
      where: { id: permintaanId },
      data: {
        statusAdmin: 'DISETUJUI_ADMIN',
        approvedBy: adminId,
        approvedAt,
        assignedAdminId: null,
        lockedAt: null,
      },
    });

    await tx.tugasPetugas.create({
      data: {
        permintaanId,
        lokasiTujuan: permintaan.peminta.divisi,
        statusTugas: 'MENUNGGU',
        dibuatOtomatis: true,
      },
    });
  });

  // Kirim push notification ke semua PETUGAS aktif (non-fatal — tidak rollback approve)
  notifyPetugasTugusBaru(_kodePermintaan, _lokasiTujuan).catch(() => null);

  return loadPermintaanDetailForResponse(prisma, permintaanId);
}

/**
 * Tolak permintaan oleh admin (wajib lock + catatan).
 *
 * @param {string} permintaanId
 * @param {string} adminId
 * @param {{ catatanAdmin: string }} data
 */
export async function rejectPermintaan(permintaanId, adminId, data) {
  await prisma.$transaction(async (tx) => {
    const permintaan = await tx.permintaan.findUnique({
      where: { id: permintaanId },
      select: {
        id: true,
        statusAdmin: true,
        assignedAdminId: true,
        lockedAt: true,
      },
    });

    assertPermintaanPendingAdmin(permintaan);
    assertAdminHoldsActiveLock(permintaan, adminId);

    await tx.permintaan.update({
      where: { id: permintaanId },
      data: {
        statusAdmin: 'DITOLAK_ADMIN',
        approvedBy: adminId,
        approvedAt: new Date(),
        catatanAdmin: data.catatanAdmin,
        assignedAdminId: null,
        lockedAt: null,
      },
    });
  });

  return loadPermintaanDetailForResponse(prisma, permintaanId);
}
