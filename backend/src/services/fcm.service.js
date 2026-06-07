/**
 * src/services/fcm.service.js
 *
 * Firebase Cloud Messaging — kirim push notification ke device PETUGAS.
 * Selalu non-fatal: error FCM tidak boleh membatalkan business flow utama.
 */

import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getMessaging } from 'firebase-admin/messaging';
import prisma from '../config/prisma.js';
import { env } from '../config/env.js';

let _initialized = false;

function initFirebase() {
  if (_initialized) return true;
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) {
    console.warn('[FCM] FIREBASE_SERVICE_ACCOUNT_JSON tidak diset — push notification dinonaktifkan');
    return false;
  }

  try {
    const serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
    if (!getApps().length) {
      initializeApp({ credential: cert(serviceAccount) });
      console.log('[FCM] Firebase Admin berhasil diinisialisasi ✓');
    }
    _initialized = true;
    return true;
  } catch (e) {
    console.error('[FCM] Gagal inisialisasi Firebase Admin:', e.message);
    return false;
  }
}

/**
 * Ambil semua FCM token milik PETUGAS yang aktif.
 *
 * @returns {Promise<string[]>}
 */
export async function getPetugasTokens() {
  const rows = await prisma.deviceToken.findMany({
    where: {
      user: { role: 'PETUGAS', statusAkun: 'AKTIF' },
    },
    select: { token: true },
  });
  return rows.map((r) => r.token);
}

/**
 * Kirim FCM multicast ke daftar token.
 * Non-fatal: log error tapi tidak throw.
 *
 * @param {string[]} tokens
 * @param {{ title: string, body: string, data?: Record<string, string> }} payload
 */
export async function sendPushToTokens(tokens, { title, body, data = {} }) {
  if (!tokens.length) return;
  if (!initFirebase()) return;

  try {
    const result = await getMessaging().sendEachForMulticast({
      tokens,
      notification: { title, body },
      data: Object.fromEntries(
        Object.entries(data).map(([k, v]) => [k, String(v)]),
      ),
      android: {
        priority: 'high',
        notification: {
          channelId: 'gatk_tugas',
          sound: 'default',
        },
      },
    });

    const failed = result.responses.filter((r) => !r.success);
    console.log(
      `[FCM] Terkirim ${result.successCount}/${tokens.length}` +
        (failed.length ? ` | Gagal: ${failed.length}` : ''),
    );

    // Hapus token yang sudah tidak valid (unregistered / invalid)
    const invalidTokens = [];
    result.responses.forEach((r, i) => {
      const code = r.error?.code;
      if (
        code === 'messaging/registration-token-not-registered' ||
        code === 'messaging/invalid-registration-token'
      ) {
        invalidTokens.push(tokens[i]);
      }
    });

    if (invalidTokens.length) {
      await prisma.deviceToken
        .deleteMany({ where: { token: { in: invalidTokens } } })
        .catch(() => null);
      console.log(`[FCM] Dihapus ${invalidTokens.length} token tidak valid`);
    }
  } catch (e) {
    console.error('[FCM] Send error:', e.message);
  }
}

/**
 * Helper: kirim notifikasi "tugas baru" ke semua PETUGAS aktif.
 * Dipanggil setelah approvePermintaan commit.
 *
 * @param {string} kodePermintaan
 * @param {string} lokasiTujuan
 */
export async function notifyPetugasTugusBaru(kodePermintaan, lokasiTujuan) {
  try {
    const tokens = await getPetugasTokens();
    await sendPushToTokens(tokens, {
      title: 'Tugas Baru Tersedia',
      body: `Permintaan ${kodePermintaan} → ${lokasiTujuan} menunggu diambil.`,
      data: { type: 'TUGAS_BARU', kodePermintaan, lokasiTujuan },
    });
  } catch (e) {
    console.error('[FCM] notifyPetugasTugusBaru error:', e.message);
  }
}
