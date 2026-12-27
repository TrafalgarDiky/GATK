import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'core/network/api_client.dart';
import 'core/services/fcm_service.dart';
import 'core/theme/app_theme.dart';
import 'features/auth/data/auth_repository.dart';
import 'features/auth/presentation/providers/auth_provider.dart';
import 'features/dashboard/data/dashboard_repository.dart';
import 'features/dashboard/presentation/providers/dashboard_provider.dart';
import 'features/tugas/data/tugas_repository.dart';
import 'features/tugas/presentation/providers/tugas_provider.dart';
import 'shared/navigation/app_router.dart';

class GatkApp extends StatefulWidget {
  const GatkApp({super.key});

  @override
  State<GatkApp> createState() => _GatkAppState();
}

class _GatkAppState extends State<GatkApp> {
  late final ApiClient _apiClient;
  late final AuthProvider _authProvider;
  late final TugasProvider _tugasProvider;
  late final DashboardProvider _dashboardProvider;
  late final AuthRepository _authRepository;
  late final FcmService _fcmService;

  @override
  void initState() {
    super.initState();

    _apiClient = ApiClient();

    _authRepository = AuthRepository(_apiClient);
    _fcmService = FcmService(_apiClient);
    _authProvider = AuthProvider(_authRepository, _fcmService);

    // Wire up auth failure callback: when token refresh fails, force logout
    _apiClient.onAuthFailed = _authProvider.handleAuthFailure;
    _apiClient.onPasswordChangeRequired =
        _authProvider.markPasswordChangeRequired;

    _tugasProvider = TugasProvider(TugasRepository(_apiClient));
    _dashboardProvider = DashboardProvider(DashboardRepository(_apiClient));

    // Init FCM permission + foreground listener
    _fcmService.init();
  }

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: _authProvider),
        ChangeNotifierProvider.value(value: _tugasProvider),
        ChangeNotifierProvider.value(value: _dashboardProvider),
        Provider.value(value: _authRepository),
        Provider.value(value: _fcmService),
      ],
      child: _AppWithRouter(authProvider: _authProvider),
    );
  }
}

class _AppWithRouter extends StatefulWidget {
  final AuthProvider authProvider;

  const _AppWithRouter({required this.authProvider});

  @override
  State<_AppWithRouter> createState() => _AppWithRouterState();
}

class _AppWithRouterState extends State<_AppWithRouter> {
  late final _router = buildAppRouter(widget.authProvider);
  bool _initialized = false;

  @override
  void initState() {
    super.initState();
    _init();
  }

  Future<void> _init() async {
    try {
      await widget.authProvider.initialize();
    } catch (_) {
      // Pastikan spinner tidak muter selamanya walau ada crash tak terduga
    }
    if (mounted) setState(() => _initialized = true);
  }

  @override
  Widget build(BuildContext context) {
    if (!_initialized) {
      return MaterialApp(
        theme: AppTheme.light,
        debugShowCheckedModeBanner: false,
        home: const Scaffold(
          backgroundColor: Color(0xFF0E1421),
          body: Center(
            child: SizedBox(
              width: 26,
              height: 26,
              child: CircularProgressIndicator(
                strokeWidth: 3,
                color: Color(0xFF7AA2FF),
                backgroundColor: Color(0x29FFFFFF),
              ),
            ),
          ),
        ),
      );
    }

    return MaterialApp.router(
      title: 'GATK Petugas',
      theme: AppTheme.light,
      debugShowCheckedModeBanner: false,
      routerConfig: _router,
    );
  }
}
