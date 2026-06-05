import 'package:flutter/foundation.dart';
import '../../data/dashboard_repository.dart';
import '../../data/models/dashboard_model.dart';

class DashboardProvider extends ChangeNotifier {
  final DashboardRepository _repo;

  DashboardSummary? _summary;
  bool _loading = false;
  String? _error;

  DashboardSummary? get summary => _summary;
  bool get loading => _loading;
  String? get error => _error;

  DashboardProvider(this._repo);

  Future<void> load() async {
    _loading = true;
    _error = null;
    notifyListeners();

    try {
      _summary = await _repo.getDashboard();
    } catch (e) {
      _error = e.toString();
    } finally {
      _loading = false;
      notifyListeners();
    }
  }
}
