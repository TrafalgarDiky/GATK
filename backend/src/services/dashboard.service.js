/**
 * src/services/dashboard.service.js
 *
 * Business logic dashboard ringkas per role (Phase 6).
 * Read-only aggregation — tidak mengubah stok / workflow.
 */

import prisma from '../config/prisma.js';
import { countLowStockBarang } from './barang.service.js';
import {
  DASHBOARD_ADMIN_MOVEMENT_WINDOW_DAYS,
  DASHBOARD_STAFF_RECENT_LIMIT,
  DASHBOARD_STAFF_STATUS_KEYS,
  DASHBOARD_PETUGAS_COMPLETED_WINDOW_DAYS,
} from '../validators/dashboard.schema.js';

const JENIS_LOG_STOK_ALL = [
  'PERMINTAAN_DISETUJUI',
  'RESTOCK',
  'PENYESUAIAN',
];

// =============================================================
// Internal helpers
// =============================================================

/**
 * Rentang waktu UTC untuk widget pergerakan stok & selesai (N hari terakhir).
 *
 * @param {number} days
 */
function buildUtcWindow(days) {
  const to = new Date();
  const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);

  return {
    windowDays: days,
    from: from.toISOString(),
    to: to.toISOString(),
    fromDate: from,
    toDate: to,
  };
}

/**
 * Normalisasi hasil groupBy log_stok ke object per jenis (selalu 3 key).
 *
 * @param {Array<{ jenis: string, _count: { _all: number }, _sum: { perubahan: number | null } }>} groups
 */
function mapStockMovementByJenis(groups) {
  /** @type {Record<string, { count: number, totalChange: number }>} */
  const byJenis = {};

  for (const jenis of JENIS_LOG_STOK_ALL) {
    byJenis[jenis] = { count: 0, totalChange: 0 };
  }

  for (const row of groups) {
    byJenis[row.jenis] = {
      count: row._count._all,
      totalChange: row._sum.perubahan ?? 0,
    };
  }

  return byJenis;
}

// =============================================================
// Public API -- Admin dashboard (Step 6.1)
// =============================================================

/**
 * Widget dashboard admin: inventori, antrian permintaan, pergerakan stok, distribusi selesai.
 *
 * Lock Phase 6:
 *   - total stok: skuCount + totalUnit
 *   - low stock: count only (reuse countLowStockBarang)
 *   - movement: counter per jenis, window 7 hari (log_stok.createdAt)
 *   - completed: permintaan SELESAI, updatedAt dalam window yang sama
 *
 * @returns {Promise<{
 *   inventory: { skuCount: number, totalUnit: number, lowStockCount: number },
 *   permintaan: { pendingCount: number },
 *   stockMovement: {
 *     windowDays: number,
 *     from: string,
 *     to: string,
 *     byJenis: Record<string, { count: number, totalChange: number }>,
 *   },
 *   delivery: { completedCount: number, windowDays: number, from: string, to: string },
 * }>}
 */
export async function getAdminDashboard() {
  const window = buildUtcWindow(DASHBOARD_ADMIN_MOVEMENT_WINDOW_DAYS);

  const [
    barangAgg,
    lowStockCount,
    pendingCount,
    movementGroups,
    completedCount,
    weeklyFlowLogs,
  ] = await Promise.all([
    prisma.barang.aggregate({
      _count: { _all: true },
      _sum: { stok: true },
    }),
    countLowStockBarang(),
    prisma.permintaan.count({
      where: { statusAdmin: 'MENUNGGU_ADMIN' },
    }),
    prisma.logStok.groupBy({
      by: ['jenis'],
      where: {
        createdAt: {
          gte: window.fromDate,
          lte: window.toDate,
        },
      },
      _count: { _all: true },
      _sum: { perubahan: true },
    }),
    prisma.permintaan.count({
      where: {
        statusAdmin: 'SELESAI',
        updatedAt: {
          gte: window.fromDate,
          lte: window.toDate,
        },
      },
    }),
    // Fetch raw log entries for sparkline (units out per day, last 7 days)
    prisma.logStok.findMany({
      where: {
        createdAt: { gte: window.fromDate, lte: window.toDate },
      },
      select: { perubahan: true, createdAt: true },
    }),
  ]);

  // Build 7-bucket sparkline: bucket[0] = oldest day, bucket[6] = today
  const weeklyFlow = Array(7).fill(0);
  const nowMs = Date.now();
  for (const log of weeklyFlowLogs) {
    const daysAgo = Math.floor((nowMs - new Date(log.createdAt).getTime()) / 86_400_000);
    if (daysAgo >= 0 && daysAgo < 7) {
      weeklyFlow[6 - daysAgo] += Math.abs(log.perubahan);
    }
  }

  const byJenis = mapStockMovementByJenis(movementGroups);
  const totalUnitsOut = Math.abs(byJenis.PERMINTAAN_DISETUJUI?.totalChange ?? 0);

  return {
    inventory: {
      skuCount: barangAgg._count._all,
      totalUnit: barangAgg._sum.stok ?? 0,
      lowStockCount,
    },
    permintaan: {
      pendingCount,
    },
    stockMovement: {
      windowDays: window.windowDays,
      from: window.from,
      to: window.to,
      byJenis,
      weeklyFlow,
      totalUnitsOut,
    },
    delivery: {
      completedCount,
      windowDays: window.windowDays,
      from: window.from,
      to: window.to,
    },
  };
}

// =============================================================
// Public API -- Staff dashboard (Step 6.2)
// =============================================================

/**
 * Build summary permintaan staff dari hasil groupBy (semua status key, default 0).
 *
 * @param {Array<{ statusAdmin: string, _count: { _all: number } }>} groups
 */
function buildStaffPermintaanSummary(groups) {
  /** @type {Record<string, number>} */
  const summary = {};

  for (const status of DASHBOARD_STAFF_STATUS_KEYS) {
    summary[status] = 0;
  }

  let total = 0;

  for (const row of groups) {
    summary[row.statusAdmin] = row._count._all;
    total += row._count._all;
  }

  summary.total = total;

  return summary;
}

/**
 * Widget dashboard staff: ringkasan status + 5 permintaan terbaru milik peminta.
 *
 * Lock Phase 6:
 *   - scope pemintaId = userId
 *   - recent max 5, createdAt DESC
 *   - jumlahItem = count item saja (tanpa nested items/barang)
 *
 * @param {string} pemintaId
 * @returns {Promise<{
 *   summary: Record<string, number>,
 *   recentPermintaan: Array<{
 *     id: string,
 *     kodePermintaan: string,
 *     statusAdmin: string,
 *     createdAt: string,
 *     jumlahItem: number,
 *   }>,
 * }>}
 */
export async function getStaffDashboard(pemintaId) {
  const [statusGroups, recentRows, diantarCount] = await Promise.all([
    prisma.permintaan.groupBy({
      by: ['statusAdmin'],
      where: { pemintaId },
      _count: { _all: true },
    }),
    prisma.permintaan.findMany({
      where: { pemintaId },
      orderBy: { createdAt: 'desc' },
      take: DASHBOARD_STAFF_RECENT_LIMIT,
      select: {
        id: true,
        kodePermintaan: true,
        statusAdmin: true,
        createdAt: true,
        _count: { select: { items: true } },
        items: { select: { jumlahDiminta: true } },
      },
    }),
    // Count permintaan yang sedang aktif diantar petugas (tugas SEDANG_DIANTAR)
    prisma.tugasPetugas.count({
      where: {
        statusTugas: 'SEDANG_DIANTAR',
        permintaan: { pemintaId },
      },
    }),
  ]);

  const summary = buildStaffPermintaanSummary(statusGroups);
  summary.SEDANG_DIANTAR = diantarCount;

  return {
    summary,
    recentPermintaan: recentRows.map((row) => ({
      id: row.id,
      kodePermintaan: row.kodePermintaan,
      statusAdmin: row.statusAdmin,
      createdAt: row.createdAt.toISOString(),
      jumlahItem: row._count.items,
      totalUnit: row.items.reduce((sum, item) => sum + item.jumlahDiminta, 0),
    })),
  };
}

// =============================================================
// Public API -- Petugas dashboard (Step 6.3)
// =============================================================

/**
 * Widget dashboard petugas: tugas tersedia, aktif, selesai (total + 7 hari).
 *
 * Lock Phase 6 (L6=C):
 *   - available: MENUNGGU + petugasId null (global pool)
 *   - active: petugasId = me + DIAMBIL | SEDANG_DIANTAR
 *   - completedTotal: semua SELESAI milik petugas
 *   - completedLast7Days: SELESAI + updatedAt dalam window UTC
 *
 * @param {string} petugasId
 * @returns {Promise<{
 *   summary: {
 *     availableCount: number,
 *     activeCount: number,
 *     completedTotal: number,
 *     completedLast7Days: number,
 *   },
 *   window: { days: number, from: string, to: string },
 * }>}
 */
export async function getPetugasDashboard(petugasId) {
  const window = buildUtcWindow(DASHBOARD_PETUGAS_COMPLETED_WINDOW_DAYS);

  const [availableCount, activeCount, completedTotal, completedLast7Days] =
    await Promise.all([
      prisma.tugasPetugas.count({
        where: {
          statusTugas: 'MENUNGGU',
          petugasId: null,
        },
      }),
      prisma.tugasPetugas.count({
        where: {
          petugasId,
          statusTugas: { in: ['DIAMBIL', 'SEDANG_DIANTAR'] },
        },
      }),
      prisma.tugasPetugas.count({
        where: {
          petugasId,
          statusTugas: 'SELESAI',
        },
      }),
      prisma.tugasPetugas.count({
        where: {
          petugasId,
          statusTugas: 'SELESAI',
          updatedAt: {
            gte: window.fromDate,
            lte: window.toDate,
          },
        },
      }),
    ]);

  return {
    summary: {
      availableCount,
      activeCount,
      completedTotal,
      completedLast7Days,
    },
    window: {
      days: window.windowDays,
      from: window.from,
      to: window.to,
    },
  };
}
