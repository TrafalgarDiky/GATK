import 'package:dio/dio.dart';
import 'package:flutter/foundation.dart';
import '../../data/tugas_repository.dart';
import '../../data/models/tugas_model.dart';

class TugasProvider extends ChangeNotifier {
  final TugasRepository _repo;

  List<TugasModel> _available = [];
  List<TugasModel> _myTugas = [];
  List<TugasModel> _riwayat = [];

  bool _loadingAvailable = false;
  bool _loadingMyTugas = false;
  bool _loadingRiwayat = false;
  bool _actionLoading = false;

  String? _errorAvailable;
  String? _errorMyTugas;
  String? _errorRiwayat;
  String? _actionError;
  String? _actionErrorCode;

  List<TugasModel> get available => _available;
  List<TugasModel> get myTugas => _myTugas;
  List<TugasModel> get riwayat => _riwayat;

  bool get loadingAvailable => _loadingAvailable;
  bool get loadingMyTugas => _loadingMyTugas;
  bool get loadingRiwayat => _loadingRiwayat;
  bool get actionLoading => _actionLoading;

  String? get errorAvailable => _errorAvailable;
  String? get errorMyTugas => _errorMyTugas;
  String? get errorRiwayat => _errorRiwayat;
  String? get actionError => _actionError;
  String? get actionErrorCode => _actionErrorCode;

  TugasProvider(this._repo);

  Future<void> loadAvailable() async {
    _loadingAvailable = true;
    _errorAvailable = null;
    notifyListeners();

    try {
      final result = await _repo.getAvailable();
      _available = result.items;
    } catch (e) {
      _errorAvailable = e.toString();
    } finally {
      _loadingAvailable = false;
      notifyListeners();
    }
  }

  Future<void> loadMyTugas() async {
    _loadingMyTugas = true;
    _errorMyTugas = null;
    notifyListeners();

    try {
      final result = await _repo.getMyTugas();
      _myTugas = result.items;
    } catch (e) {
      _errorMyTugas = e.toString();
    } finally {
      _loadingMyTugas = false;
      notifyListeners();
    }
  }

  Future<void> loadRiwayat() async {
    _loadingRiwayat = true;
    _errorRiwayat = null;
    notifyListeners();

    try {
      final result = await _repo.getHistory();
      _riwayat = result.items;
    } catch (e) {
      _errorRiwayat = e.toString();
    } finally {
      _loadingRiwayat = false;
      notifyListeners();
    }
  }

  Future<TugasModel?> getDetail(String id) async {
    try {
      return await _repo.getById(id);
    } catch (_) {
      return null;
    }
  }

  void clearActionError() {
    _actionError = null;
    _actionErrorCode = null;
    notifyListeners();
  }

  Future<TugasModel?> takeTugas(String id) => _runAction(() => _repo.take(id));
  Future<TugasModel?> releaseTugas(String id) =>
      _runAction(() => _repo.release(id));
  Future<TugasModel?> startDeliver(String id) =>
      _runAction(() => _repo.startDeliver(id));
  Future<TugasModel?> completeTugas(String id) =>
      _runAction(() => _repo.complete(id));

  Future<TugasModel?> _runAction(Future<TugasModel> Function() fn) async {
    _actionLoading = true;
    _actionError = null;
    _actionErrorCode = null;
    notifyListeners();

    try {
      final result = await fn();
      _actionLoading = false;
      notifyListeners();
      return result;
    } catch (e) {
      _actionErrorCode = _extractErrorCode(e);
      _actionError = _parseActionError(e);
      _actionLoading = false;
      notifyListeners();
      return null;
    }
  }

  /// Ambil `error.code` dari body respons backend (sendError), jika ada.
  String? _extractErrorCode(dynamic e) {
    if (e is! DioException) return null;
    final data = e.response?.data;
    if (data is! Map) return null;
    final error = data['error'];
    if (error is! Map) return null;
    final code = error['code'];
    return code is String ? code : null;
  }

  String _parseActionError(dynamic e) {
    if (e is DioException) {
      final response = e.response;
      if (response == null) {
        // Timeout / koneksi gagal: tidak ada respons dari server
        return 'Tidak dapat terhubung ke server.';
      }
      final code = _extractErrorCode(e);
      final status = response.statusCode;
      if (code == 'TUGAS_ALREADY_TAKEN') {
        return 'Tugas sudah diambil petugas lain.';
      }
      if (code == 'INVALID_STATUS_TRANSITION') {
        return 'Status tugas tidak memungkinkan aksi ini.';
      }
      if (code == 'TUGAS_NOT_FOUND' || status == 404) {
        return 'Tugas tidak ditemukan.';
      }
      if (code == 'FORBIDDEN' || status == 403) {
        return 'Anda tidak memiliki akses ke tugas ini.';
      }
      return 'Gagal memproses. Coba lagi.';
    }

    // Fallback untuk error selain DioException
    final str = e.toString();
    if (str.contains('TUGAS_ALREADY_TAKEN')) {
      return 'Tugas sudah diambil petugas lain.';
    }
    if (str.contains('INVALID_STATUS_TRANSITION')) {
      return 'Status tugas tidak memungkinkan aksi ini.';
    }
    if (str.contains('TUGAS_NOT_FOUND') || str.contains('404')) {
      return 'Tugas tidak ditemukan.';
    }
    if (str.contains('FORBIDDEN') || str.contains('403')) {
      return 'Anda tidak memiliki akses ke tugas ini.';
    }
    if (str.contains('SocketException') ||
        str.contains('Connection refused')) {
      return 'Tidak dapat terhubung ke server.';
    }
    return 'Gagal memproses. Coba lagi.';
  }
}
