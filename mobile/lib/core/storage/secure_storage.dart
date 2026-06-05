import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class SecureStorage {
  static const _storage = FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  );

  static const _keyAccess = 'gatk_access_token';
  static const _keyRefresh = 'gatk_refresh_token';

  static Future<void> saveTokens({
    required String accessToken,
    required String refreshToken,
  }) async {
    await Future.wait([
      _storage.write(key: _keyAccess, value: accessToken),
      _storage.write(key: _keyRefresh, value: refreshToken),
    ]);
  }

  static Future<void> saveAccessToken(String token) =>
      _storage.write(key: _keyAccess, value: token);

  static Future<String?> getAccessToken() => _storage.read(key: _keyAccess);

  static Future<String?> getRefreshToken() => _storage.read(key: _keyRefresh);

  static Future<void> clearTokens() async {
    await Future.wait([
      _storage.delete(key: _keyAccess),
      _storage.delete(key: _keyRefresh),
    ]);
  }
}
