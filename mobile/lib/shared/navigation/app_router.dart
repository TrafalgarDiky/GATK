import 'package:go_router/go_router.dart';
import '../../features/auth/presentation/providers/auth_provider.dart';
import '../../features/auth/presentation/screens/login_screen.dart';
import '../../features/dashboard/presentation/screens/dashboard_screen.dart';
import '../../features/tugas/presentation/screens/available_tugas_screen.dart';
import '../../features/tugas/presentation/screens/my_tugas_screen.dart';
import '../../features/tugas/presentation/screens/riwayat_tugas_screen.dart';
import '../../features/tugas/presentation/screens/tugas_detail_screen.dart';
import '../../features/profil/presentation/screens/profil_screen.dart';
import 'main_shell.dart';

GoRouter buildAppRouter(AuthProvider authProvider) {
  return GoRouter(
    initialLocation: '/dashboard',
    refreshListenable: authProvider,
    redirect: (context, state) {
      final status = authProvider.status;

      if (status == AuthStatus.unknown) return null;

      final isLoginRoute = state.matchedLocation == '/login';

      if (status == AuthStatus.unauthenticated && !isLoginRoute) {
        return '/login';
      }

      if (status == AuthStatus.authenticated && isLoginRoute) {
        return '/dashboard';
      }

      return null;
    },
    routes: [
      GoRoute(
        path: '/login',
        builder: (context, state) => const LoginScreen(),
      ),
      StatefulShellRoute.indexedStack(
        builder: (context, state, shell) => MainShell(shell: shell),
        branches: [
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/dashboard',
                builder: (context, state) => const DashboardScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/tugas/available',
                builder: (context, state) =>
                    const AvailableTugasScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/tugas/me',
                builder: (context, state) => const MyTugasScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/riwayat',
                builder: (context, state) =>
                    const RiwayatTugasScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/profil',
                builder: (context, state) => const ProfilScreen(),
              ),
            ],
          ),
        ],
      ),
      GoRoute(
        path: '/tugas/:id',
        builder: (context, state) => TugasDetailScreen(
          id: state.pathParameters['id']!,
        ),
      ),
    ],
  );
}
