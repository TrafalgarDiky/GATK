import 'package:go_router/go_router.dart';
import '../../features/auth/presentation/providers/auth_provider.dart';
import '../../features/auth/presentation/screens/login_screen.dart';
import '../../features/splash/presentation/screens/splash_screen.dart';
import '../../features/dashboard/presentation/screens/dashboard_screen.dart';
import '../../features/tugas/presentation/screens/daftar_tugas_screen.dart';
import '../../features/tugas/presentation/screens/proses_tugas_screen.dart';
import '../../features/tugas/presentation/screens/riwayat_tugas_screen.dart';
import '../../features/tugas/presentation/screens/tugas_detail_screen.dart';
import '../../features/profil/presentation/screens/profil_screen.dart';
import 'main_shell.dart';

GoRouter buildAppRouter(AuthProvider authProvider) {
  return GoRouter(
    initialLocation: '/splash',
    refreshListenable: authProvider,
    redirect: (context, state) {
      final status = authProvider.status;
      if (status == AuthStatus.unknown) return null;

      final loc = state.matchedLocation;
      final isPublic = loc == '/login' || loc == '/splash';

      if (status == AuthStatus.unauthenticated && !isPublic) {
        return '/login';
      }
      if (status == AuthStatus.authenticated && isPublic) {
        return '/dashboard';
      }
      return null;
    },
    routes: [
      GoRoute(
        path: '/splash',
        builder: (context, state) => const SplashScreen(),
      ),
      GoRoute(
        path: '/login',
        builder: (context, state) => const LoginScreen(),
      ),
      // Profil as a push route (not in bottom nav)
      GoRoute(
        path: '/profil',
        builder: (context, state) => const ProfilScreen(),
      ),
      // Main shell with 4 tabs — must come BEFORE /tugas/:id so static
      // shell paths (/tugas/daftar, /tugas/proses) are matched first.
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
                path: '/tugas/daftar',
                builder: (context, state) => const DaftarTugasScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/tugas/proses',
                builder: (context, state) => const ProsesTugasScreen(),
              ),
            ],
          ),
          StatefulShellBranch(
            routes: [
              GoRoute(
                path: '/riwayat',
                builder: (context, state) => const RiwayatTugasScreen(),
              ),
            ],
          ),
        ],
      ),
      // Task detail as push — dynamic :id must come AFTER the shell so
      // /tugas/daftar and /tugas/proses are not mistakenly captured here.
      GoRoute(
        path: '/tugas/:id',
        builder: (context, state) => TugasDetailScreen(
          id: state.pathParameters['id']!,
        ),
      ),
    ],
  );
}
