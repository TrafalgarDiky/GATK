import 'package:dio/dio.dart';
import '../constants/api_constants.dart';
import '../storage/secure_storage.dart';
import 'api_error.dart';

class ApiClient {
  late final Dio _dio;

  // Set by AuthProvider after creation to avoid circular dependency
  void Function()? onAuthFailed;

  // Dipanggil saat backend membalas 403 PASSWORD_CHANGE_REQUIRED
  // (mis. Admin me-reset password saat petugas sedang login).
  void Function()? onPasswordChangeRequired;

  ApiClient() {
    _dio = Dio(
      BaseOptions(
        baseUrl: ApiConstants.baseUrl,
        connectTimeout: const Duration(seconds: 8),
        receiveTimeout: const Duration(seconds: 8),
        headers: {'Content-Type': 'application/json'},
      ),
    );

    _dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: _onRequest,
        onError: _onError,
      ),
    );
  }

  Future<void> _onRequest(
    RequestOptions options,
    RequestInterceptorHandler handler,
  ) async {
    final token = await SecureStorage.getAccessToken();
    if (token != null) {
      options.headers['Authorization'] = 'Bearer $token';
    }
    handler.next(options);
  }

  Future<void> _onError(
    DioException err,
    ErrorInterceptorHandler handler,
  ) async {
    final status = err.response?.statusCode;

    if (status == 403 && apiErrorCode(err) == 'PASSWORD_CHANGE_REQUIRED') {
      onPasswordChangeRequired?.call();
      handler.next(err);
      return;
    }

    if (status != 401) {
      handler.next(err);
      return;
    }

    // 401 dari login / ganti password berarti kredensial salah, bukan token
    // kedaluwarsa — jangan refresh (bisa memicu retry berulang / logout paksa).
    final path = err.requestOptions.path;
    if (path.contains(ApiConstants.login) ||
        path.contains(ApiConstants.changePassword)) {
      handler.next(err);
      return;
    }

    // Avoid refresh loop: if this IS the refresh request, fail immediately
    if (err.requestOptions.path.contains(ApiConstants.refresh)) {
      await SecureStorage.clearTokens();
      onAuthFailed?.call();
      handler.reject(err);
      return;
    }

    try {
      final refreshToken = await SecureStorage.getRefreshToken();
      if (refreshToken == null) throw Exception('no_refresh_token');

      // Use a fresh Dio instance to avoid re-triggering this interceptor
      final refreshDio = Dio(BaseOptions(baseUrl: ApiConstants.baseUrl));
      final refreshResp = await refreshDio.post(
        ApiConstants.refresh,
        data: {'refreshToken': refreshToken},
      );

      final newAccessToken = refreshResp.data['data']['accessToken'] as String;
      await SecureStorage.saveAccessToken(newAccessToken);

      // Retry the original request with the new token
      final retryOpts = err.requestOptions;
      retryOpts.headers['Authorization'] = 'Bearer $newAccessToken';
      final retryResp = await _dio.fetch(retryOpts);
      handler.resolve(retryResp);
    } catch (_) {
      await SecureStorage.clearTokens();
      onAuthFailed?.call();
      handler.reject(err);
    }
  }

  Future<Response> get(String path, {Map<String, dynamic>? params}) =>
      _dio.get(path, queryParameters: params);

  Future<Response> post(String path, {dynamic data}) =>
      _dio.post(path, data: data);

  Future<Response> patch(String path, {dynamic data}) =>
      _dio.patch(path, data: data);

  Future<Response> delete(String path, {dynamic data}) =>
      _dio.delete(path, data: data);
}
