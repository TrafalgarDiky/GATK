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
    try {
      final token = await SecureStorage.getAccessToken();
      if (token == null) {
        _status = AuthStatus.unauthenticated;
        notifyListeners();
        return;
      }

      final me = await _repo.getMe();
      _user = me;
      _status = AuthStatus.authenticated;
      _fcm.registerToken();
    } catch (_) {
      // SecureStorage error, network error, atau token invalid → treat as logout
      await SecureStorage.clearTokens().catchError((_) {});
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

  /// Dipanggil ApiClient saat backend membalas PASSWORD_CHANGE_REQUIRED.
  /// Router akan otomatis mengarahkan ke /ganti-password.
  void markPasswordChangeRequired() {
    final current = _user;
    if (current == null || current.mustChangePassword) return;
    _user = current.copyWith(mustChangePassword: true);
    notifyListeners();
  }

  /// Ganti password lalu muat ulang profil dari backend, supaya
  /// mustChangePassword ikut ter-update (false) dan router membuka menu utama.
  /// Melempar error dari backend apa adanya — pesan dipetakan di layar.
  Future<void> changePassword({
    required String currentPassword,
    required String newPassword,
  }) async {
    await _repo.changePassword(
      currentPassword: currentPassword,
      newPassword: newPassword,
    );
    try {
      _user = await _repo.getMe();
    } catch (_) {
      // Password sudah berhasil diganti di backend; kalau /me gagal,
      // cukup set flag lokal supaya petugas tidak terkunci di layar ini.
      _user = _user?.copyWith(mustChangePassword: false);
    }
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
    if (str.contains('SocketException') || str.contains('Connection refused')) {
      return 'Tidak dapat terhubung ke server.';
    }
    return 'Login gagal. Coba lagi.';
  }
}
