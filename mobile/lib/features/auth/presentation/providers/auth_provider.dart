import 'package:flutter/foundation.dart';
import '../../data/auth_repository.dart';
import '../../data/models/user_model.dart';
import '../../../../core/storage/secure_storage.dart';
import '../../../../core/services/fcm_service.dart';

enum AuthStatus { unknown, authenticated, unauthenticated }

class AuthProvider extends ChangeNotifier {
  final AuthRepository _repo;
  final FcmService _fcm;

  AuthStatus _status = AuthStatus.unknown;
  UserModel? _user;
  String? _errorMessage;
  bool _loading = false;

  AuthStatus get status => _status;
  UserModel? get user => _user;
  String? get errorMessage => _errorMessage;
  bool get loading => _loading;
  bool get isAuthenticated => _status == AuthStatus.authenticated;
  bool get mustChangePassword => _user?.mustChangePassword ?? false;

  AuthProvider(this._repo, this._fcm);

  Future<void> initialize() async {
    // Cek token dulu — kalau tidak ada, langsung login tanpa API call
    final token = await SecureStorage.getAccessToken();
    if (token == null) {
      _status = AuthStatus.unauthenticated;
      notifyListeners();
      return;
    }

    // Token ada → verifikasi ke server
    try {
      final me = await _repo.getMe();
      _user = me;
      _status = AuthStatus.authenticated;
      // Re-register FCM token (mungkin token berubah sejak login terakhir)
      _fcm.registerToken();
    } catch (_) {
      await SecureStorage.clearTokens();
      _status = AuthStatus.unauthenticated;
    }
    notifyListeners();
  }

  Future<bool> login(String email, String password) async {
    _loading = true;
    _errorMessage = null;
    notifyListeners();

    try {
      _user = await _repo.login(email, password);
      _status = AuthStatus.authenticated;
      _loading = false;
      notifyListeners();
      // Daftarkan FCM token ke backend (non-blocking)
      _fcm.registerToken();
      return true;
    } catch (e) {
      _errorMessage = _parseError(e);
      _status = AuthStatus.unauthenticated;
      _loading = false;
      notifyListeners();
      return false;
    }
  }

  Future<void> logout() async {
    // Hapus FCM token dari backend sebelum logout
    await _fcm.unregisterToken();
    await _repo.logout();
    _user = null;
    _status = AuthStatus.unauthenticated;
    notifyListeners();
  }

  // Called by ApiClient when token refresh fails
  void handleAuthFailure() {
    _user = null;
    _status = AuthStatus.unauthenticated;
    notifyListeners();
  }

  void refreshUser(UserModel updated) {
    _user = updated;
    notifyListeners();
  }

  void clearError() {
    _errorMessage = null;
    notifyListeners();
  }

  String _parseError(dynamic e) {
    final str = e.toString();
    if (str.contains('ACCOUNT_NOT_ACTIVE') ||
        str.contains('ACCOUNT_PENDING') ||
        str.contains('Akun belum')) {
      return 'Akun belum diverifikasi admin.';
    }
    if (str.contains('INVALID_CREDENTIALS') ||
        str.contains('401') ||
        str.contains('password salah')) {
      return 'Email atau password salah.';
    }
    if (str.contains('ACCOUNT_REJECTED') || str.contains('ditolak')) {
      return 'Akun telah ditolak. Hubungi admin.';
    }
    if (str.contains('SocketException') ||
        str.contains('Connection refused')) {
      return 'Tidak dapat terhubung ke server.';
    }
    return 'Login gagal. Coba lagi.';
  }
}
