import 'package:flutter/foundation.dart';

class ApiConstants {
  static String get baseUrl {
    if (kIsWeb) return 'http://localhost:3000/api/v1';
    // Android emulator → 10.0.2.2
    // Real device     → IP PC kamu, misal 192.168.1.5
    return 'http://192.168.1.13:3000/api/v1';
  }

  // Auth
  static const String login = '/auth/login';
  static const String refresh = '/auth/refresh';
  static const String logout = '/auth/logout';
  static const String me = '/auth/me';
  static const String changePassword = '/auth/change-password';

  // Dashboard
  static const String dashboardPetugas = '/dashboard/petugas';

  // Tugas
  static const String tugasAvailable = '/tugas/available';
  static const String tugasMe = '/tugas/me';
  static const String tugasHistory = '/tugas/history';

  static String tugasById(String id) => '/tugas/$id';
  static String tugasTake(String id) => '/tugas/$id/take';
  static String tugasRelease(String id) => '/tugas/$id/release';
  static String tugasStartDeliver(String id) => '/tugas/$id/start-deliver';
  static String tugasComplete(String id) => '/tugas/$id/complete';

  // Notifikasi (FCM device token)
  static const String deviceToken = '/notifikasi/device-token';
}
