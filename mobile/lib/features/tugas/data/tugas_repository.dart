import '../../../core/network/api_client.dart';
import '../../../core/constants/api_constants.dart';
import 'models/tugas_model.dart';

class TugasRepository {
  final ApiClient _client;

  TugasRepository(this._client);

  Future<PaginatedTugas> getAvailable({int page = 1, int limit = 20}) async {
    final resp = await _client.get(
      ApiConstants.tugasAvailable,
      params: {'page': page, 'limit': limit},
    );
    return PaginatedTugas.fromJson(resp.data['data'] as Map<String, dynamic>);
  }

  Future<PaginatedTugas> getMyTugas({int page = 1, int limit = 20}) async {
    final resp = await _client.get(
      ApiConstants.tugasMe,
      params: {'page': page, 'limit': limit},
    );
    return PaginatedTugas.fromJson(resp.data['data'] as Map<String, dynamic>);
  }

  Future<PaginatedTugas> getHistory({int page = 1, int limit = 20}) async {
    final resp = await _client.get(
      ApiConstants.tugasHistory,
      params: {'page': page, 'limit': limit},
    );
    return PaginatedTugas.fromJson(resp.data['data'] as Map<String, dynamic>);
  }

  Future<TugasModel> getById(String id) async {
    final resp = await _client.get(ApiConstants.tugasById(id));
    return TugasModel.fromJson(resp.data['data'] as Map<String, dynamic>);
  }

  Future<TugasModel> take(String id) async {
    final resp = await _client.post(ApiConstants.tugasTake(id));
    return TugasModel.fromJson(resp.data['data'] as Map<String, dynamic>);
  }

  Future<TugasModel> release(String id) async {
    final resp = await _client.post(ApiConstants.tugasRelease(id));
    return TugasModel.fromJson(resp.data['data'] as Map<String, dynamic>);
  }

  Future<TugasModel> startDeliver(String id) async {
    final resp = await _client.post(ApiConstants.tugasStartDeliver(id));
    return TugasModel.fromJson(resp.data['data'] as Map<String, dynamic>);
  }

  Future<TugasModel> complete(String id) async {
    final resp = await _client.post(ApiConstants.tugasComplete(id));
    return TugasModel.fromJson(resp.data['data'] as Map<String, dynamic>);
  }
}
