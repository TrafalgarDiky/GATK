import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../providers/tugas_provider.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../shared/widgets/status_badge.dart';
import '../../../../shared/widgets/empty_state.dart';

class RiwayatTugasScreen extends StatefulWidget {
  const RiwayatTugasScreen({super.key});

  @override
  State<RiwayatTugasScreen> createState() => _RiwayatTugasScreenState();
}

class _RiwayatTugasScreenState extends State<RiwayatTugasScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<TugasProvider>().loadRiwayat();
    });
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<TugasProvider>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Riwayat Tugas'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => context.read<TugasProvider>().loadRiwayat(),
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: _buildBody(provider),
    );
  }

  Widget _buildBody(TugasProvider provider) {
    if (provider.loadingRiwayat) {
      return const Center(child: CircularProgressIndicator());
    }

    if (provider.errorRiwayat != null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.wifi_off_rounded,
                color: AppTheme.textSecondary, size: 48),
            const SizedBox(height: 12),
            const Text('Gagal memuat',
                style: TextStyle(color: AppTheme.textSecondary)),
            const SizedBox(height: 16),
            OutlinedButton(
              onPressed: () => context.read<TugasProvider>().loadRiwayat(),
              child: const Text('Coba Lagi'),
            ),
          ],
        ),
      );
    }

    if (provider.riwayat.isEmpty) {
      return EmptyState(
        icon: Icons.history_rounded,
        title: 'Belum Ada Riwayat',
        subtitle: 'Tugas yang telah selesai akan muncul di sini.',
        onRefresh: () => context.read<TugasProvider>().loadRiwayat(),
      );
    }

    return RefreshIndicator(
      onRefresh: () => context.read<TugasProvider>().loadRiwayat(),
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: provider.riwayat.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (context, i) {
          final tugas = provider.riwayat[i];
          final permintaan = tugas.permintaan;

          return InkWell(
            onTap: () => context.push('/tugas/${tugas.id}'),
            borderRadius: BorderRadius.circular(12),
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
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          permintaan?.kodePermintaan ?? '—',
                          style:
                              Theme.of(context).textTheme.titleMedium,
                        ),
                      ),
                      StatusBadge(status: tugas.statusTugas),
                    ],
                  ),
                  if (permintaan != null) ...[
                    const SizedBox(height: 8),
                    Row(
                      children: [
                        const Icon(Icons.person_outline_rounded,
                            size: 14,
                            color: AppTheme.textSecondary),
                        const SizedBox(width: 4),
                        Text(
                          permintaan.peminta.nama,
                          style:
                              Theme.of(context).textTheme.bodySmall,
                        ),
                        const SizedBox(width: 12),
                        const Icon(Icons.business_outlined,
                            size: 14,
                            color: AppTheme.textSecondary),
                        const SizedBox(width: 4),
                        Text(
                          permintaan.peminta.divisi,
                          style:
                              Theme.of(context).textTheme.bodySmall,
                        ),
                      ],
                    ),
                  ],
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      const Icon(Icons.check_circle_outline_rounded,
                          size: 14,
                          color: AppTheme.textSecondary),
                      const SizedBox(width: 4),
                      Text(
                        'Selesai ${formatTimeAgo(tugas.updatedAt)}',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}
