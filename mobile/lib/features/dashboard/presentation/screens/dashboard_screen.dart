import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../providers/dashboard_provider.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../tugas/presentation/providers/tugas_provider.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/tugas_card.dart';
import '../../../../shared/widgets/empty_state.dart';
import '../../../../shared/widgets/app_header.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<DashboardProvider>().load();
      context.read<TugasProvider>().loadAvailable();
      context.read<TugasProvider>().loadMyTugas();
    });
  }

  Future<void> _onRefresh() async {
    await Future.wait([
      context.read<DashboardProvider>().load(),
      context.read<TugasProvider>().loadAvailable(),
      context.read<TugasProvider>().loadMyTugas(),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final dashboard = context.watch<DashboardProvider>();
    final tugas = context.watch<TugasProvider>();

    return Scaffold(
      backgroundColor: AppTheme.surface,
      appBar: AppHeader(subtitle: 'Beranda', auth: auth),
      body: RefreshIndicator(
        onRefresh: _onRefresh,
        color: AppTheme.primary,
        child: CustomScrollView(
          physics: const AlwaysScrollableScrollPhysics(),
          slivers: [
            SliverPadding(
              padding: const EdgeInsets.all(16),
              sliver: SliverList(
                delegate: SliverChildListDelegate([
                  // Greeting
                  _buildGreeting(auth, tugas),
                  const SizedBox(height: 16),
                  // 3 stat tiles
                  if (dashboard.summary != null) ...[
                    _buildStatRow(dashboard, tugas),
                    const SizedBox(height: 24),
                  ] else if (dashboard.loading) ...[
                    _buildStatRowSkeleton(),
                    const SizedBox(height: 24),
                  ],
                  // Active tasks
                  if (tugas.myTugas.isNotEmpty) ...[
                    _SectionHead(
                      title: 'Sedang Diproses',
                      action: 'Semua',
                      onAction: () => context.go('/tugas/proses'),
                    ),
                    const SizedBox(height: 10),
                    ...tugas.myTugas.take(1).map((t) => TugasCard(
                          tugas: t,
                          onTap: () => context.push('/tugas/${t.id}'),
                        )),
                    const SizedBox(height: 24),
                  ],
                  // Available tasks
                  _SectionHead(
                    title: 'Permintaan Baru',
                    trailing: '${tugas.available.length} tugas',
                    action: 'Lihat semua',
                    onAction: () => context.go('/tugas/daftar'),
                  ),
                  const SizedBox(height: 10),
                  if (tugas.loadingAvailable && tugas.available.isEmpty)
                    const Center(
                      child: Padding(
                        padding: EdgeInsets.symmetric(vertical: 32),
                        child: CircularProgressIndicator(),
                      ),
                    )
                  else if (tugas.available.isEmpty)
                    EmptyState(
                      icon: Icons.inbox_rounded,
                      title: 'Tidak ada tugas baru',
                      subtitle: 'Semua permintaan sudah diproses.',
                    )
                  else
                    ...tugas.available.map((t) => Padding(
                          padding: const EdgeInsets.only(bottom: 10),
                          child: TugasCard(
                            tugas: t,
                            onTap: () => context.push('/tugas/${t.id}'),
                          ),
                        )),
                  const SizedBox(height: 16),
                ]),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildGreeting(AuthProvider auth, TugasProvider tugas) {
    final hour = DateTime.now().hour;
    final greet = hour < 11
        ? 'Selamat pagi'
        : hour < 15
            ? 'Selamat siang'
            : hour < 19
                ? 'Selamat sore'
                : 'Selamat malam';
    final firstName = auth.user?.nama.split(' ').first ?? '';
    final availableCount = tugas.available.length;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          '$greet, $firstName',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 21,
            fontWeight: FontWeight.w800,
            color: AppTheme.textPrimary,
            letterSpacing: -0.4,
          ),
        ),
        const SizedBox(height: 3),
        Text(
          availableCount > 0
              ? 'Ada $availableCount permintaan baru menunggu diproses.'
              : 'Tidak ada tugas baru saat ini.',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 13,
            color: AppTheme.textSecondary,
          ),
        ),
      ],
    );
  }

  Widget _buildStatRow(DashboardProvider dashboard, TugasProvider tugas) {
    final s = dashboard.summary!;
    return Row(
      children: [
        Expanded(
          child: _StatTile(
            tint: const Color(0xFFFCEFCF),
            icon: Icons.inbox_rounded,
            iconColor: const Color(0xFFB45309),
            value: s.availableCount.toString(),
            label: 'Tersedia',
            onTap: () => context.go('/tugas/daftar'),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _StatTile(
            tint: AppTheme.statusDiambilBg,
            icon: Icons.layers_rounded,
            iconColor: AppTheme.statusDiambilText,
            value: s.activeCount.toString(),
            label: 'Diproses',
            onTap: () => context.go('/tugas/proses'),
          ),
        ),
        const SizedBox(width: 10),
        Expanded(
          child: _StatTile(
            tint: AppTheme.statusSelesaiBg,
            icon: Icons.check_circle_rounded,
            iconColor: AppTheme.statusSelesaiText,
            value: s.completedLast7Days.toString(),
            label: 'Selesai',
            onTap: () => context.go('/riwayat'),
          ),
        ),
      ],
    );
  }

  Widget _buildStatRowSkeleton() {
    return Row(
      children: List.generate(3, (_) => Expanded(
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 4),
          child: Container(
            height: 96,
            decoration: BoxDecoration(
              color: AppTheme.surface2,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppTheme.divider),
            ),
          ),
        ),
      )),
    );
  }
}

class _StatTile extends StatelessWidget {
  final Color tint;
  final IconData icon;
  final Color iconColor;
  final String value;
  final String label;
  final VoidCallback onTap;

  const _StatTile({
    required this.tint,
    required this.icon,
    required this.iconColor,
    required this.value,
    required this.label,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Material(
      color: AppTheme.cardBg,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(14),
        child: Container(
          padding: const EdgeInsets.all(13),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: AppTheme.divider),
            boxShadow: const [
              BoxShadow(
                color: Color(0x0D0E1726),
                blurRadius: 3,
                offset: Offset(0, 1),
              ),
            ],
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: tint,
                  borderRadius: BorderRadius.circular(9),
                ),
                child: Icon(icon, color: iconColor, size: 17),
              ),
              const SizedBox(height: 9),
              Text(
                value,
                style: GoogleFonts.jetBrainsMono(
                  fontSize: 24,
                  fontWeight: FontWeight.w800,
                  color: AppTheme.textPrimary,
                  letterSpacing: -0.5,
                ),
              ),
              const SizedBox(height: 3),
              Text(
                label,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: AppTheme.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SectionHead extends StatelessWidget {
  final String title;
  final String? trailing;
  final String? action;
  final VoidCallback? onAction;

  const _SectionHead({
    required this.title,
    this.trailing,
    this.action,
    this.onAction,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Text(
          title,
          style: GoogleFonts.plusJakartaSans(
            fontSize: 14.5,
            fontWeight: FontWeight.w700,
            color: AppTheme.textPrimary,
            letterSpacing: -0.1,
          ),
        ),
        if (trailing != null) ...[
          const SizedBox(width: 8),
          Text(
            trailing!,
            style: GoogleFonts.jetBrainsMono(
              fontSize: 12,
              color: AppTheme.textSecondary,
            ),
          ),
        ],
        const Spacer(),
        if (action != null)
          GestureDetector(
            onTap: onAction,
            child: Row(
              children: [
                Text(
                  action!,
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: AppTheme.primary,
                  ),
                ),
                const Icon(Icons.chevron_right_rounded,
                    size: 15, color: AppTheme.primary),
              ],
            ),
          ),
      ],
    );
  }
}
