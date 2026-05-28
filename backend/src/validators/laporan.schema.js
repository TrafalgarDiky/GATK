/**
 * src/validators/laporan.schema.js
 *
 * Zod schema untuk endpoint laporan (Phase 6).
 * Dipakai di controllers/laporan.controller.js lewat .parse().
 */

import { z } from 'zod';

// =============================================================
// Period helpers -- default bulan kalender UTC (L9)
// =============================================================

/**
 * Awal & akhir bulan kalender saat ini (UTC).
 *
 * @returns {{ from: Date, to: Date }}
 */
export function getDefaultLaporanPeriodUtc() {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();

  const from = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const to = new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999));

  return { from, to };
}

/**
 * Resolve periode laporan setelah validasi query.
 * - Tanpa from & to -> bulan kalender UTC berjalan
 * - Hanya from -> sampai akhir bulan UTC dari `from`
 * - Hanya to   -> dari awal bulan UTC dari `to`
 *
 * @param {{ from?: Date, to?: Date }} input
 * @returns {{ from: Date, to: Date }}
 */
export function resolveLaporanPeriod({ from, to }) {
  if (!from && !to) {
    return getDefaultLaporanPeriodUtc();
  }

  if (from && to) {
    return { from, to };
  }

  if (from) {
    const year = from.getUTCFullYear();
    const month = from.getUTCMonth();
    return {
      from,
      to: new Date(Date.UTC(year, month + 1, 0, 23, 59, 59, 999)),
    };
  }

  const year = to.getUTCFullYear();
  const month = to.getUTCMonth();
  return {
    from: new Date(Date.UTC(year, month, 1, 0, 0, 0, 0)),
    to,
  };
}

// =============================================================
// Laporan Period Schema -- query from/to (semua laporan Phase 6)
// =============================================================

/**
 * Validasi query periode laporan.
 *
 *   from, to -> optional ISO date/datetime; default bulan kalender UTC
 *   from <= to (422 jika melanggar)
 */
export const laporanPeriodSchema = z
  .object({
    from: z.coerce.date({ message: 'from harus format tanggal valid' }).optional(),

    to: z.coerce.date({ message: 'to harus format tanggal valid' }).optional(),
  })
  .refine((data) => !(data.from && data.to && data.from > data.to), {
    message: 'from tidak boleh lebih besar dari to',
  })
  .transform((data) => resolveLaporanPeriod(data));

// =============================================================
// Laporan Stok Snapshot Schema -- GET /laporan/stok (Step 6.5)
// =============================================================

/**
 * Validasi query laporan posisi stok (snapshot saat ini).
 *
 *   search -> optional filter kode/nama barang
 */
export const laporanStokSnapshotSchema = z.object({
  search: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value)),
});
