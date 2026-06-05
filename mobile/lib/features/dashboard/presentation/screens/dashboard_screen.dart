import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../providers/dashboard_provider.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../../core/theme/app_theme.dart';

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
    });
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final dashboard = context.watch<DashboardProvider>();

    return Scaffold(
      backgroundColor: AppTheme.surface,
      body: CustomScrollView(
        slivers: [
          _buildAppBar(auth),
          SliverPadding(
            padding: const EdgeInsets.all(20),
            sliver: SliverList(
              delegate: SliverChildListDelegate([
                if (dashboard.loading)
                  const Center(
                    child: Padding(
                      padding: EdgeInsets.only(top: 40),
                      child: CircularProgressIndicator(),
                    ),
                  )
                else if (dashboard.error != null)
                  _buildError(dashboard)
                else if (dashboard.summary != null)
                  _buildContent(dashboard),
              ]),
            ),
          ),
        ],
      ),
    );
  }

  Widget _buildAppBar(AuthProvider auth) {
    return SliverAppBar(
      backgroundColor: AppTheme.primary,
      foregroundColor: Colors.white,
      expandedHeight: 130,
      pinned: true,
      flexibleSpace: FlexibleSpaceBar(
        background: Container(
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [AppTheme.primary, AppTheme.primaryDark],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          padding: const EdgeInsets.fromLTRB(20, 60, 20, 16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.end,
            children: [
              Text(
                'Selamat datang,',
                style: const TextStyle(
                  color: Colors.white70,
                  fontSize: 13,
                ),
              ),
              Text(
                auth.user?.nama ?? '—',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 20,
                  fontWeight: FontWeight.w700,
                  letterSpacing: -0.4,
                ),
              ),
            ],
          ),
        ),
        title: const Text(
          'Beranda',
          style: TextStyle(color: Colors.white, fontSize: 17),
        ),
        titlePadding: const EdgeInsets.only(left: 20, bottom: 14),
        collapseMode: CollapseMode.pin,
      ),
      actions: [
        IconButton(
          icon: const Icon(Icons.refresh_rounded, color: Colors.white),
          onPressed: () => context.read<DashboardProvider>().load(),
          tooltip: 'Refresh',
        ),
      ],
    );
  }

  Widget _buildError(DashboardProvider dashboard) {
    return Center(
      child: Column(
        children: [
          const SizedBox(height: 40),
          const Icon(Icons.wifi_off_rounded,
              color: AppTheme.textSecondary, size: 48),
          const SizedBox(height: 12),
          const Text('Gagal memuat data',
              style: TextStyle(color: AppTheme.textSecondary)),
          const SizedBox(height: 16),
          OutlinedButton(
            onPressed: () => context.read<DashboardProvider>().load(),
            child: const Text('Coba Lagi'),
          ),
        ],
      ),
    );
  }

  Widget _buildContent(DashboardProvider dashboard) {
    final s = dashboard.summary!;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        // Summary cards
        Row(
          children: [
            Expanded(
              child: _SummaryCard(
                label: 'Tersedia',
                value: s.availableCount,
                icon: Icons.inbox_rounded,
                iconColor: AppTheme.statusMenungguText,
                bgColor: AppTheme.statusMenungguBg,
                onTap: () => context.go('/tugas/available'),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _SummaryCard(
                label: 'Aktif',
                value: s.activeCount,
                icon: Icons.local_shipping_rounded,
                iconColor: AppTheme.statusDiambilText,
                bgColor: AppTheme.statusDiambilBg,
                onTap: () => context.go('/tugas/me'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        Row(
          children: [
            Expanded(
              child: _SummaryCard(
                label: 'Selesai Total',
                value: s.completedTotal,
                icon: Icons.check_circle_rounded,
                iconColor: AppTheme.statusSelesaiText,
                bgColor: AppTheme.statusSelesaiBg,
                onTap: () => context.go('/riwayat'),
              ),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: _SummaryCard(
                label: '7 Hari Ini',
                value: s.completedLast7Days,
                icon: Icons.bar_chart_rounded,
                iconColor: AppTheme.statusSedangDiantarText,
                bgColor: AppTheme.statusSedangDiantarBg,
                onTap: () => context.go('/riwayat'),
              ),
            ),
          ],
        ),
        const SizedBox(height: 28),

        // Quick actions
        Text(
          'Aksi Cepat',
          style: Theme.of(context).textTheme.titleMedium,
        ),
        const SizedBox(height: 12),
        _QuickAction(
          icon: Icons.inbox_outlined,
          title: 'Tugas Tersedia',
          subtitle: '${s.availableCount} tugas menunggu diambil',
          onTap: () => context.go('/tugas/available'),
        ),
        const SizedBox(height: 8),
        _QuickAction(
          icon: Icons.delivery_dining_rounded,
          title: 'Tugas Saya',
          subtitle: s.activeCount > 0
              ? '${s.activeCount} tugas sedang berjalan'
              : 'Tidak ada tugas aktif',
          onTap: () => context.go('/tugas/me'),
        ),
        const SizedBox(height: 8),
        _QuickAction(
          icon: Icons.history_rounded,
          title: 'Riwayat Tugas',
          subtitle: '${s.completedTotal} tugas selesai',
          onTap: () => context.go('/riwayat'),
        ),
      ],
    );
  }
}

class _SummaryCard extends StatelessWidget {
  final String label;
  final int value;
  final IconData icon;
  final Color iconColor;
  final Color bgColor;
  final VoidCallback onTap;

  const _SummaryCard({
    required this.label,
    required this.value,
    required this.icon,
    required this.iconColor,
    required this.bgColor,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: AppTheme.cardBg,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppTheme.divider),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: bgColor,
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(icon, color: iconColor, size: 18),
            ),
            const SizedBox(height: 12),
            Text(
              value.toString(),
              style: Theme.of(context).textTheme.headlineSmall?.copyWith(
                    fontSize: 26,
                    fontWeight: FontWeight.w800,
                  ),
            ),
            const SizedBox(height: 2),
            Text(
              label,
              style: Theme.of(context).textTheme.bodySmall,
            ),
          ],
        ),
      ),
    );
  }
}

class _QuickAction extends StatelessWidget {
  final IconData icon;
  final String title;
  final String subtitle;
  final VoidCallback onTap;

  const _QuickAction({
    required this.icon,
    required this.title,
    required this.subtitle,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(12),
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
        decoration: BoxDecoration(
          color: AppTheme.cardBg,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppTheme.divider),
        ),
        child: Row(
          children: [
            Icon(icon, color: AppTheme.primary, size: 22),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title,
                      style: Theme.of(context).textTheme.titleMedium?.copyWith(
                            fontSize: 14,
                          )),
                  const SizedBox(height: 2),
                  Text(subtitle,
                      style: Theme.of(context).textTheme.bodySmall),
                ],
              ),
            ),
            const Icon(Icons.chevron_right_rounded,
                color: AppTheme.textSecondary, size: 20),
          ],
        ),
      ),
    );
  }
}
