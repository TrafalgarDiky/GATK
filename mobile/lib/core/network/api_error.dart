import 'package:dio/dio.dart';

/// Kategori error untuk menentukan tampilan (ikon + pesan) di UI.
enum ApiErrorKind {
  /// Tidak ada respons dari server (timeout, koneksi gagal).
  network,

  /// 403 PASSWORD_CHANGE_REQUIRED — akun masih memakai password sementara.
  passwordChangeRequired,

  /// 403 lain (bukan PETUGAS, akun belum aktif, dll).
  forbidden,

  /// 5xx dari server.
  server,

  /// Selain di atas.
  unknown,
}

/// Ringkasan error dari respons backend (format sendError: `{ error: { code, message } }`).
class ApiErrorInfo {
  final ApiErrorKind kind;
  final String? code;
  final int? status;

  const ApiErrorInfo._(this.kind, this.code, this.status);

  factory ApiErrorInfo.from(Object? e) {
    if (e is! DioException) {
      return const ApiErrorInfo._(ApiErrorKind.unknown, null, null);
    }

    final response = e.response;
    if (response == null) {
      return const ApiErrorInfo._(ApiErrorKind.network, null, null);
    }

    final code = apiErrorCode(e);
    final status = response.statusCode;

    if (code == 'PASSWORD_CHANGE_REQUIRED') {
      return ApiErrorInfo._(ApiErrorKind.passwordChangeRequired, code, status);
    }
    if (status == 403) {
      return ApiErrorInfo._(ApiErrorKind.forbidden, code, status);
    }
    if (status != null && status >= 500) {
      return ApiErrorInfo._(ApiErrorKind.server, code, status);
    }
    return ApiErrorInfo._(ApiErrorKind.unknown, code, status);
  }
}

/// Ambil `error.code` dari body respons backend, jika ada.
String? apiErrorCode(Object? e) {
  if (e is! DioException) return null;
  final data = e.response?.data;
  if (data is! Map) return null;
  final error = data['error'];
  if (error is! Map) return null;
  final code = error['code'];
  return code is String ? code : null;
}
