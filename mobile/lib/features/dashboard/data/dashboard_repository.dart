import '../../../core/network/api_client.dart';
import '../../../core/constants/api_constants.dart';
import 'models/dashboard_model.dart';

class DashboardRepository {
  final ApiClient _client;

  DashboardRepository(this._client);

  Future<DashboardSummary> getDashboard() async {
    final resp = await _client.get(ApiConstants.dashboardPetugas);
    return DashboardSummary.fromJson(
        resp.data['data'] as Map<String, dynamic>);
  }
}
