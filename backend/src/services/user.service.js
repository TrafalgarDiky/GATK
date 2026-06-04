/**
 * src/services/user.service.js
 *
 * Business logic untuk manajemen user (Phase 3.2).
 * Controller hanya jadi tukang oper HTTP <-> service.
 *
 * Konvensi error:
 *   - Validasi query/body -> Zod di controller, service ASUMSI input bersih.
 *   - Operational error   -> throw AppError (ditangkap error-handler.js).
 *   - DB constraint       -> biarkan Prisma error bubble (P2002/P2003 dst).
 */

import { Prisma } from '@prisma/client';

import prisma from '../config/prisma.js';
import { randomInt } from 'node:crypto';
import { AppError } from '../utils/app-error.js';
import { hashPassword } from '../utils/password.js';
import { toSafeUser } from './auth.service.js';

// =============================================================
// Internal helpers
// =============================================================

/**
 * Meta pagination standar Phase 3.2 (mirror barang).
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
 * WHERE clause Prisma untuk pencarian nama/email (case-insensitive).
 *
 * @param {string | undefined} search
 * @returns {import('@prisma/client').Prisma.UserWhereInput | undefined}
 */
function buildSearchWhere(search) {
  if (!search) return undefined;

  return {
    OR: [
      { nama: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ],
  };
}

/**
 * Gabungkan filter search + role + statusAkun ke satu WHERE clause.
 *
 * @param {{ search?: string, role?: string, statusAkun?: string }} filters
 * @returns {import('@prisma/client').Prisma.UserWhereInput}
 */
function buildListWhere({ search, role, statusAkun }) {
  /** @type {import('@prisma/client').Prisma.UserWhereInput[]} */
  const andClauses = [];

  const searchWhere = buildSearchWhere(search);
  if (searchWhere) andClauses.push(searchWhere);
  if (role) andClauses.push({ role });
  if (statusAkun) andClauses.push({ statusAkun });

  return andClauses.length > 0 ? { AND: andClauses } : {};
}

/**
 * Deteksi error delete user karena masih direferensi (FK Restrict).
 * PostgreSQL RESTRICT -> PrismaClientUnknownRequestError (bukan P2003).
 *
 * @param {unknown} err
 */
function isUserInUseError(err) {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
    return true;
  }
  if (err instanceof Prisma.PrismaClientUnknownRequestError) {
    return /violates RESTRICT|foreign key constraint/i.test(err.message);
  }
  return false;
}

/** Charset untuk temp password 8-char alphanumeric (day-1 locked). */
const TEMP_PASSWORD_CHARSET =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

/**
 * Generate password sementara 8 karakter alphanumeric.
 * Contoh output: A7kP91xQ
 *
 * @returns {string}
 */
export function generateTempPassword() {
  let password = '';
  for (let i = 0; i < 8; i++) {
    password += TEMP_PASSWORD_CHARSET[randomInt(TEMP_PASSWORD_CHARSET.length)];
  }
  return password;
}

// =============================================================
// Public API -- Read (Step 3.2.1)
// =============================================================

/**
 * List user dengan pagination, search, dan filter role/statusAkun.
 * Sort: createdAt DESC (pendaftar baru di atas).
 *
 * @param {{
 *   page: number,
 *   limit: number,
 *   search?: string,
 *   role?: 'STAFF' | 'ADMIN' | 'PETUGAS',
 *   statusAkun?: 'BELUM_VERIFIKASI' | 'AKTIF' | 'DITOLAK',
 * }} query
 * @returns {Promise<{
 *   items: NonNullable<ReturnType<typeof toSafeUser>>[],
 *   meta: { page: number, limit: number, total: number, totalPages: number },
 * }>}
 */
export async function listUsers(query) {
  const { page, limit, search, role, statusAkun } = query;
  const where = buildListWhere({ search, role, statusAkun });
  const skip = (page - 1) * limit;

  const [total, rows] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
  ]);

  return {
    items: rows.map((user) => toSafeUser(user)),
    meta: buildListMeta({ page, limit, total }),
  };
}

/**
 * Detail user by id.
 *
 * @param {string} id
 * @returns {Promise<NonNullable<ReturnType<typeof toSafeUser>>>}
 * @throws {AppError} 404 USER_NOT_FOUND
 */
export async function getUserById(id) {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    throw new AppError('USER_NOT_FOUND', 'User tidak ditemukan', 404);
  }

  return toSafeUser(user);
}

// =============================================================
// Public API -- Verify / Reject (Step 3.2.2)
// =============================================================

/**
 * Verifikasi user STAFF dari register public.
 * Transisi: BELUM_VERIFIKASI -> AKTIF (hanya role STAFF).
 *
 * @param {string} id
 * @returns {Promise<NonNullable<ReturnType<typeof toSafeUser>>>}
 * @throws {AppError} 404 USER_NOT_FOUND
 * @throws {AppError} 422 INVALID_STATUS_TRANSITION
 */
export async function verifyUser(id) {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    throw new AppError('USER_NOT_FOUND', 'User tidak ditemukan', 404);
  }

  if (user.role !== 'STAFF' || user.statusAkun !== 'BELUM_VERIFIKASI') {
    throw new AppError(
      'INVALID_STATUS_TRANSITION',
      'User hanya bisa diverifikasi jika role STAFF dan status BELUM_VERIFIKASI',
      422,
    );
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { statusAkun: 'AKTIF' },
  });

  return toSafeUser(updated);
}

/**
 * Tolak user yang menunggu verifikasi.
 * Transisi: BELUM_VERIFIKASI -> DITOLAK.
 *
 * @param {string} id
 * @returns {Promise<NonNullable<ReturnType<typeof toSafeUser>>>}
 * @throws {AppError} 404 USER_NOT_FOUND
 * @throws {AppError} 422 INVALID_STATUS_TRANSITION
 */
export async function rejectUser(id) {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    throw new AppError('USER_NOT_FOUND', 'User tidak ditemukan', 404);
  }

  if (user.statusAkun !== 'BELUM_VERIFIKASI') {
    throw new AppError(
      'INVALID_STATUS_TRANSITION',
      'User hanya bisa ditolak jika status BELUM_VERIFIKASI',
      422,
    );
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { statusAkun: 'DITOLAK' },
  });

  return toSafeUser(updated);
}

/**
 * Nonaktifkan user aktif (AKTIF -> DITOLAK).
 *
 * @param {string} id
 */
export async function deactivateUser(id) {
  const user = await prisma.user.findUnique({ where: { id } });

  if (!user) {
    throw new AppError('USER_NOT_FOUND', 'User tidak ditemukan', 404);
  }

  if (user.statusAkun !== 'AKTIF') {
    throw new AppError(
      'INVALID_STATUS_TRANSITION',
      'User hanya bisa dinonaktifkan jika status AKTIF',
      422,
    );
  }

  const updated = await prisma.user.update({
    where: { id },
    data: { statusAkun: 'DITOLAK' },
  });

  return toSafeUser(updated);
}

// =============================================================
// Public API -- Admin Create (Step 3.2.3)
// =============================================================

/**
 * Buat user baru oleh admin (STAFF atau PETUGAS).
 *
 * Policy locked:
 *   - statusAkun langsung AKTIF
 *   - password temp 8-char alphanumeric + mustChangePassword=true
 *   - tempPassword hanya dikembalikan sekali di response
 *
 * @param {{ nama: string, email: string, divisi: string, role: 'STAFF' | 'PETUGAS' }} data
 * @returns {Promise<{
 *   user: NonNullable<ReturnType<typeof toSafeUser>>,
 *   tempPassword: string,
 * }>}
 * @throws {AppError} 409 DUPLICATE_ENTRY -- email sudah terdaftar
 */
export async function createUser(data) {
  const { nama, email, divisi, role } = data;

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new AppError('DUPLICATE_ENTRY', 'Email sudah terdaftar', 409);
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);

  const created = await prisma.user.create({
    data: {
      nama,
      email,
      divisi,
      role,
      passwordHash,
      statusAkun: 'AKTIF',
      mustChangePassword: true,
    },
  });

  return {
    user: toSafeUser(created),
    tempPassword,
  };
}

// =============================================================
// Public API -- Update (Step 3.2.4)
// =============================================================

/**
 * Update profil user (partial). email, statusAkun, password immutable via PATCH.
 *
 * @param {string} id - target user id
 * @param {{ nama?: string, divisi?: string, role?: 'STAFF' | 'ADMIN' | 'PETUGAS' }} data
 * @param {string} actorUserId - id admin yang melakukan request (req.user.id)
 * @returns {Promise<NonNullable<ReturnType<typeof toSafeUser>>>}
 * @throws {AppError} 404 USER_NOT_FOUND
 * @throws {AppError} 422 CANNOT_CHANGE_OWN_ROLE
 */
export async function updateUser(id, data, actorUserId) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('USER_NOT_FOUND', 'User tidak ditemukan', 404);
  }

  if (
    actorUserId === id &&
    data.role !== undefined &&
    data.role !== existing.role
  ) {
    throw new AppError(
      'CANNOT_CHANGE_OWN_ROLE',
      'Admin tidak boleh mengubah role dirinya sendiri',
      422,
    );
  }

  /** @type {import('@prisma/client').Prisma.UserUpdateInput} */
  const updatePayload = {};
  if (data.nama !== undefined) updatePayload.nama = data.nama;
  if (data.divisi !== undefined) updatePayload.divisi = data.divisi;
  if (data.role !== undefined) updatePayload.role = data.role;

  const updated = await prisma.user.update({
    where: { id },
    data: updatePayload,
  });

  return toSafeUser(updated);
}

// =============================================================
// Public API -- Delete (Step 3.2.5)
// =============================================================

/**
 * Hard delete user by id.
 *
 * @param {string} id - target user id
 * @param {string} actorUserId - id admin yang melakukan request (req.user.id)
 * @returns {Promise<void>}
 * @throws {AppError} 404 USER_NOT_FOUND
 * @throws {AppError} 422 CANNOT_DELETE_SELF
 * @throws {AppError} 409 LAST_ADMIN
 * @throws {AppError} 409 USER_IN_USE -- masih direferensi permintaan / stok_masuk / log_stok
 */
export async function deleteUser(id, actorUserId) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('USER_NOT_FOUND', 'User tidak ditemukan', 404);
  }

  if (actorUserId === id) {
    throw new AppError(
      'CANNOT_DELETE_SELF',
      'Admin tidak boleh menghapus akun sendiri',
      422,
    );
  }

  if (existing.role === 'ADMIN') {
    const adminCount = await prisma.user.count({ where: { role: 'ADMIN' } });
    if (adminCount <= 1) {
      throw new AppError(
        'LAST_ADMIN',
        'Admin terakhir tidak boleh dihapus',
        409,
      );
    }
  }

  try {
    await prisma.user.delete({ where: { id } });
  } catch (err) {
    if (isUserInUseError(err)) {
      throw new AppError(
        'USER_IN_USE',
        'User tidak dapat dihapus karena masih direferensi.',
        409,
      );
    }
    throw err;
  }
}

// =============================================================
// Public API -- Reset Password (Step 3.2.6)
// =============================================================

/**
 * Reset password user oleh admin (admin-assisted).
 *
 * Policy locked:
 *   - temp password 8-char alphanumeric (reuse generateTempPassword)
 *   - mustChangePassword = true
 *   - tempPassword hanya dikembalikan sekali di response
 *   - admin reset password diri sendiri BOLEH
 *
 * @param {string} id - target user id
 * @returns {Promise<{
 *   user: NonNullable<ReturnType<typeof toSafeUser>>,
 *   tempPassword: string,
 * }>}
 * @throws {AppError} 404 USER_NOT_FOUND
 */
export async function resetUserPassword(id) {
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) {
    throw new AppError('USER_NOT_FOUND', 'User tidak ditemukan', 404);
  }

  const tempPassword = generateTempPassword();
  const passwordHash = await hashPassword(tempPassword);

  const updated = await prisma.user.update({
    where: { id },
    data: {
      passwordHash,
      mustChangePassword: true,
    },
  });

  return {
    user: toSafeUser(updated),
    tempPassword,
  };
}
