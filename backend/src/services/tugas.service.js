/**
 * src/services/tugas.service.js
 *
 * Business logic workflow tugas petugas (Phase 5).
 * Pure delivery tracking — TIDAK mengubah stok.
 *
 * Konvensi error:
 *   - Validasi query -> Zod di controller, service ASUMSI input bersih.
 *   - Operational error -> throw AppError.
 */

import prisma from '../config/prisma.js';
import { AppError } from '../utils/app-error.js';
import {
  toSafePemintaSummary,
  toSafePermintaanItem,
} from './permintaan.service.js';

// =============================================================
// Internal helpers -- response shaping
// =============================================================

/**
 * Shape aman record tugas_petugas untuk response API.
 *
 * @param {import('@prisma/client').TugasPetugas} record
 */
export function toSafeTugas(record) {
  if (!record) return null;

  return {
    id: record.id,
    permintaanId: record.permintaanId,
    petugasId: record.petugasId,
    lokasiTujuan: record.lokasiTujuan,
    statusTugas: record.statusTugas,
    dibuatOtomatis: record.dibuatOtomatis,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

/**
 * Ringkasan permintaan untuk list/detail tugas.
 *
 * @param {{
 *   id: string,
 *   kodePermintaan: string,
 *   statusAdmin: import('@prisma/client').StatusAdmin,
 *   peminta: { id: string, nama: string, divisi: string },
 *   _count?: { items: number },
 * }} permintaan
 */
function toSafePermintaanTugasSummary(permintaan) {
  const safe = {
    id: permintaan.id,
    kodePermintaan: permintaan.kodePermintaan,
    statusAdmin: permintaan.statusAdmin,
    peminta: toSafePemintaSummary(permintaan.peminta),
  };

  if (permintaan._count !== undefined) {
    safe.jumlahItem = permintaan._count.items;
  }

  return safe;
}

/**
 * Tugas + ringkasan permintaan untuk response list.
 *
 * @param {import('@prisma/client').TugasPetugas & {
 *   permintaan: {
 *     id: string,
 *     kodePermintaan: string,
 *     statusAdmin: import('@prisma/client').StatusAdmin,
 *     peminta: { id: string, nama: string, divisi: string },
 *     _count: { items: number },
 *   },
 * }} row
 */
export function toSafeTugasListItem(row) {
  const { permintaan, ...tugas } = row;
  const safe = toSafeTugas(tugas);
  safe.permintaan = toSafePermintaanTugasSummary(permintaan);
  return safe;
}

/**
 * Meta pagination standar Phase 5 (mirror permintaan).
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
 * Map item permintaan (include barang) ke response safe.
 *
 * @param {Array<import('@prisma/client').PermintaanItem & { barang: { id: string, kodeBarang: string, namaBarang: string, satuan: string } }>} items
 */
function mapPermintaanItemsToSafe(items) {
  return items.map((item) => {
    const { barang, ...row } = item;
    return toSafePermintaanItem(row, barang);
  });
}

/**
 * Cek apakah PETUGAS boleh melihat detail tugas (L6).
 *
 * @param {import('@prisma/client').TugasPetugas} tugas
 * @param {string} callerId
 */
function petugasCanViewTugas(tugas, callerId) {
  if (tugas.statusTugas === 'MENUNGGU' && tugas.petugasId === null) {
    return true;
  }

  return tugas.petugasId === callerId;
}

/** Include permintaan ringkas untuk query list tugas. */
const permintaanListInclude = {
  permintaan: {
    select: {
      id: true,
      kodePermintaan: true,
      statusAdmin: true,
      peminta: {
        select: { id: true, nama: true, divisi: true },
      },
      _count: {
        select: { items: true },
      },
    },
  },
};

/** Include khusus monitoring admin — tambah petugas agar nama tampil di tabel. */
const permintaanMonitoringInclude = {
  permintaan: {
    select: {
      id: true,
      kodePermintaan: true,
      statusAdmin: true,
      peminta: {
        select: { id: true, nama: true, divisi: true },
      },
      _count: {
        select: { items: true },
      },
    },
  },
  petugas: {
    select: { id: true, nama: true },
  },
};

// =============================================================
// Public API -- Read (Step 5.1a)
// =============================================================

/**
 * List tugas tersedia (antrian pull): MENUNGGU + belum ada petugas.
 * Sort: createdAt ASC (FIFO, locked L8).
 *
 * @param {{ page: number, limit: number }} query
 */
export async function listAvailableTugas(query) {
  const { page, limit } = query;
  const where = {
    statusTugas: 'MENUNGGU',
    petugasId: null,
  };
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.tugasPetugas.count({ where }),
    prisma.tugasPetugas.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      skip,
      take: limit,
      include: permintaanListInclude,
    }),
  ]);

  return {
    items: rows.map((row) => toSafeTugasListItem(row)),
    meta: buildListMeta({ page, limit, total }),
  };
}

/**
 * List tugas aktif milik petugas: DIAMBIL + SEDANG_DIANTAR.
 * Sort: updatedAt DESC (aktivitas terbaru di atas).
 *
 * @param {string} petugasId - req.user.id
 * @param {{ page: number, limit: number }} query
 */
export async function listMyTugas(petugasId, query) {
  const { page, limit } = query;
  const where = {
    petugasId,
    statusTugas: { in: ['DIAMBIL', 'SEDANG_DIANTAR'] },
  };
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.tugasPetugas.count({ where }),
    prisma.tugasPetugas.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
      include: permintaanListInclude,
    }),
  ]);

  return {
    items: rows.map((row) => toSafeTugasListItem(row)),
    meta: buildListMeta({ page, limit, total }),
  };
}

// =============================================================
// Public API -- Read (Step 5.1b)
// =============================================================

/**
 * List riwayat tugas selesai milik petugas.
 * Sort: updatedAt DESC.
 *
 * @param {string} petugasId
 * @param {{ page: number, limit: number }} query
 */
export async function listHistoryTugas(petugasId, query) {
  const { page, limit } = query;
  const where = {
    petugasId,
    statusTugas: 'SELESAI',
  };
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.tugasPetugas.count({ where }),
    prisma.tugasPetugas.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit,
      include: permintaanListInclude,
    }),
  ]);

  return {
    items: rows.map((row) => toSafeTugasListItem(row)),
    meta: buildListMeta({ page, limit, total }),
  };
}

/**
 * WHERE clause monitoring admin (L10).
 *
 * @param {{
 *   search?: string,
 *   status?: import('@prisma/client').StatusTugas,
 * }} filters
 * @returns {import('@prisma/client').Prisma.TugasPetugasWhereInput}
 */
function buildMonitoringWhere({ search, status }) {
  /** @type {import('@prisma/client').Prisma.TugasPetugasWhereInput[]} */
  const andClauses = [];

  if (status) {
    andClauses.push({ statusTugas: status });
  }

  if (search) {
    andClauses.push({
      permintaan: {
        OR: [
          { kodePermintaan: { contains: search, mode: 'insensitive' } },
          { peminta: { nama: { contains: search, mode: 'insensitive' } } },
        ],
      },
    });
  }

  return andClauses.length > 0 ? { AND: andClauses } : {};
}

/**
 * Monitoring semua tugas (ADMIN).
 * Sort: createdAt DESC.
 *
 * @param {{
 *   page: number,
 *   limit: number,
 *   search?: string,
 *   status?: import('@prisma/client').StatusTugas,
 * }} query
 */
export async function listMonitoringTugas(query) {
  const { page, limit, search, status } = query;
  const where = buildMonitoringWhere({ search, status });
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.tugasPetugas.count({ where }),
    prisma.tugasPetugas.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
      include: permintaanMonitoringInclude,
    }),
  ]);

  return {
    items: rows.map((row) => {
      const { permintaan, petugas, ...tugas } = row;
      const safe = toSafeTugas(tugas);
      safe.permintaan = toSafePermintaanTugasSummary(permintaan);
      safe.petugas = petugas ? { id: petugas.id, nama: petugas.nama } : null;
      return safe;
    }),
    meta: buildListMeta({ page, limit, total }),
  };
}

/** Include lengkap untuk detail tugas. */
const permintaanDetailInclude = {
  permintaan: {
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
    },
  },
};

/**
 * Detail tugas by id.
 *
 * Scope locked:
 *   - PETUGAS: available (MENUNGGU + null petugas) atau milik sendiri; else 404
 *   - ADMIN: semua
 *
 * @param {string} id
 * @param {{ callerId: string, role: 'STAFF' | 'ADMIN' | 'PETUGAS' }} scope
 * @throws {AppError} 404 TUGAS_NOT_FOUND
 */
export async function getTugasById(id, scope) {
  const row = await prisma.tugasPetugas.findUnique({
    where: { id },
    include: permintaanDetailInclude,
  });

  if (
    !row ||
    (scope.role === 'PETUGAS' && !petugasCanViewTugas(row, scope.callerId))
  ) {
    throw new AppError('TUGAS_NOT_FOUND', 'Tugas tidak ditemukan', 404);
  }

  const { permintaan, ...tugas } = row;
  const safe = toSafeTugas(tugas);
  safe.permintaan = {
    ...toSafePermintaanTugasSummary({
      id: permintaan.id,
      kodePermintaan: permintaan.kodePermintaan,
      statusAdmin: permintaan.statusAdmin,
      peminta: permintaan.peminta,
    }),
    items: mapPermintaanItemsToSafe(permintaan.items),
  };

  return safe;
}

// =============================================================
// Internal helpers -- mutasi (Step 5.2)
// =============================================================

/**
 * @param {string} tugasId
 */
async function findTugasForMutation(tugasId) {
  return prisma.tugasPetugas.findUnique({
    where: { id: tugasId },
    select: {
      id: true,
      statusTugas: true,
      petugasId: true,
      permintaanId: true,
    },
  });
}

/**
 * @param {Awaited<ReturnType<typeof findTugasForMutation>>} tugas
 * @param {string} petugasId
 */
function assertTugasOwner(tugas, petugasId) {
  if (!tugas) {
    throw new AppError('TUGAS_NOT_FOUND', 'Tugas tidak ditemukan', 404);
  }

  if (tugas.petugasId !== petugasId) {
    throw new AppError(
      'FORBIDDEN',
      'Hanya petugas yang memegang tugas yang boleh memproses',
      403,
    );
  }
}

/**
 * Response detail setelah mutasi (PETUGAS scope).
 *
 * @param {string} tugasId
 * @param {string} petugasId
 */
async function loadTugasDetailAfterMutation(tugasId, petugasId) {
  return getTugasById(tugasId, { callerId: petugasId, role: 'PETUGAS' });
}

// =============================================================
// Public API -- Take / Release (Step 5.2)
// =============================================================

/**
 * Ambil tugas dari antrian (pull, atomic).
 *
 * @param {string} tugasId
 * @param {string} petugasId
 */
export async function takeTugas(tugasId, petugasId) {
  const existing = await findTugasForMutation(tugasId);

  if (!existing) {
    throw new AppError('TUGAS_NOT_FOUND', 'Tugas tidak ditemukan', 404);
  }

  if (existing.statusTugas !== 'MENUNGGU' || existing.petugasId !== null) {
    if (existing.petugasId !== null) {
      throw new AppError(
        'TUGAS_ALREADY_TAKEN',
        'Tugas sudah diambil petugas lain',
        409,
      );
    }

    throw new AppError(
      'INVALID_STATUS_TRANSITION',
      'Tugas hanya bisa diambil saat status MENUNGGU',
      422,
    );
  }

  const updated = await prisma.tugasPetugas.updateMany({
    where: {
      id: tugasId,
      statusTugas: 'MENUNGGU',
      petugasId: null,
    },
    data: {
      petugasId,
      statusTugas: 'DIAMBIL',
    },
  });

  if (updated.count === 0) {
    throw new AppError(
      'TUGAS_ALREADY_TAKEN',
      'Tugas sudah diambil petugas lain',
      409,
    );
  }

  return loadTugasDetailAfterMutation(tugasId, petugasId);
}

/**
 * Lepas tugas kembali ke antrian (hanya dari DIAMBIL, L1).
 *
 * @param {string} tugasId
 * @param {string} petugasId
 */
export async function releaseTugas(tugasId, petugasId) {
  const existing = await findTugasForMutation(tugasId);

  if (!existing) {
    throw new AppError('TUGAS_NOT_FOUND', 'Tugas tidak ditemukan', 404);
  }

  if (existing.petugasId !== petugasId) {
    throw new AppError(
      'FORBIDDEN',
      'Hanya petugas yang memegang tugas yang boleh melepas',
      403,
    );
  }

  if (existing.statusTugas !== 'DIAMBIL') {
    throw new AppError(
      'INVALID_STATUS_TRANSITION',
      'Tugas hanya bisa dilepas saat status DIAMBIL',
      422,
    );
  }

  await prisma.tugasPetugas.update({
    where: { id: tugasId },
    data: {
      petugasId: null,
      statusTugas: 'MENUNGGU',
    },
  });

  return loadTugasDetailAfterMutation(tugasId, petugasId);
}

// =============================================================
// Public API -- Start deliver / Complete (Step 5.3)
// =============================================================

/**
 * Mulai antar barang: DIAMBIL -> SEDANG_DIANTAR.
 *
 * @param {string} tugasId
 * @param {string} petugasId
 */
export async function startDeliverTugas(tugasId, petugasId) {
  const existing = await findTugasForMutation(tugasId);
  assertTugasOwner(existing, petugasId);

  if (existing.statusTugas !== 'DIAMBIL') {
    throw new AppError(
      'INVALID_STATUS_TRANSITION',
      'Tugas hanya bisa mulai antar saat status DIAMBIL',
      422,
    );
  }

  await prisma.tugasPetugas.update({
    where: { id: tugasId },
    data: { statusTugas: 'SEDANG_DIANTAR' },
  });

  return loadTugasDetailAfterMutation(tugasId, petugasId);
}

/**
 * Selesaikan distribusi — atomic update tugas + permintaan (tanpa ubah stok).
 *
 * @param {string} tugasId
 * @param {string} petugasId
 */
export async function completeTugas(tugasId, petugasId) {
  await prisma.$transaction(async (tx) => {
    const tugas = await tx.tugasPetugas.findUnique({
      where: { id: tugasId },
      select: {
        id: true,
        statusTugas: true,
        petugasId: true,
        permintaanId: true,
      },
    });

    assertTugasOwner(tugas, petugasId);

    if (tugas.statusTugas !== 'SEDANG_DIANTAR') {
      throw new AppError(
        'INVALID_STATUS_TRANSITION',
        'Tugas hanya bisa diselesaikan saat status SEDANG_DIANTAR',
        422,
      );
    }

    const permintaan = await tx.permintaan.findUnique({
      where: { id: tugas.permintaanId },
      select: { id: true, statusAdmin: true },
    });

    if (!permintaan || permintaan.statusAdmin !== 'DISETUJUI_ADMIN') {
      throw new AppError(
        'INVALID_STATUS_TRANSITION',
        'Permintaan tidak dalam status yang bisa diselesaikan',
        422,
      );
    }

    await tx.tugasPetugas.update({
      where: { id: tugasId },
      data: { statusTugas: 'SELESAI' },
    });

    await tx.permintaan.update({
      where: { id: tugas.permintaanId },
      data: { statusAdmin: 'SELESAI' },
    });
  });

  return loadTugasDetailAfterMutation(tugasId, petugasId);
}
