import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import '../network/api_client.dart';
import '../constants/api_constants.dart';

/// Notification channel untuk Android 8+
const _kChannelId = 'gatk_tugas';
const _kChannelName = 'Tugas GATK';

final _localNotif = FlutterLocalNotificationsPlugin();

/// Handler pesan FCM saat app di background/terminated.
/// Berjalan di isolate terpisah — harus init plugin sendiri.
@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  // Init plugin di isolate background (tidak share state dengan main isolate)
  const android = AndroidInitializationSettings('@mipmap/ic_launcher');
  await _localNotif.initialize(const InitializationSettings(android: android));
  _showLocalNotification(message);
}

void _showLocalNotification(RemoteMessage message) {
  final n = message.notification;
  if (n == null) return;

  _localNotif.show(
    message.hashCode,
    n.title,
    n.body,
    const NotificationDetails(
      android: AndroidNotificationDetails(
        _kChannelId,
        _kChannelName,
        importance: Importance.high,
        priority: Priority.high,
        enableVibration: true,
      ),
    ),
  );
}

class FcmService {
  final ApiClient _api;

  FcmService(this._api);

  /// Inisialisasi local notification channel (dipanggil sekali di main).
  static Future<void> initLocalNotifications() async {
    const android = AndroidInitializationSettings('@mipmap/ic_launcher');
    await _localNotif.initialize(
      const InitializationSettings(android: android),
    );

    await _localNotif
        .resolvePlatformSpecificImplementation<
            AndroidFlutterLocalNotificationsPlugin>()
        ?.createNotificationChannel(
          const AndroidNotificationChannel(
            _kChannelId,
            _kChannelName,
            importance: Importance.high,
            enableVibration: true,
          ),
        );
  }

  /// Minta izin notifikasi (Android 13+) dan daftarkan listener foreground.
  Future<void> init() async {
    await FirebaseMessaging.instance.requestPermission(
      alert: true,
      badge: true,
      sound: true,
    );

    // Tampilkan notifikasi saat app foreground
    FirebaseMessaging.onMessage.listen(_showLocalNotification);
  }

  /// Ambil FCM token dan kirim ke backend.
  /// Dipanggil setelah login berhasil.
  Future<void> registerToken() async {
    try {
      final token = await FirebaseMessaging.instance.getToken();
      if (token == null) {
        debugPrint('[FCM] getToken() returned null — Firebase belum siap?');
        return;
      }
      debugPrint('[FCM] Token: ${token.substring(0, 20)}...');

      await _api.post(
        ApiConstants.deviceToken,
        data: {'token': token, 'platform': 'android'},
      );
      debugPrint('[FCM] Token berhasil didaftarkan ke backend ✓');
    } catch (e) {
      debugPrint('[FCM] registerToken error: $e');
    }
  }

  /// Hapus token dari backend dan invalidasi token FCM lokal.
  /// Dipanggil saat logout.
  Future<void> unregisterToken() async {
    try {
      await _api.delete(ApiConstants.deviceToken);
    } catch (_) {}
    try {
      await FirebaseMessaging.instance.deleteToken();
    } catch (_) {}
  }
}
