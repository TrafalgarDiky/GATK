import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../providers/tugas_provider.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/tugas_card.dart';
import '../../../../shared/widgets/empty_state.dart';

class AvailableTugasScreen extends StatefulWidget {
  const AvailableTugasScreen({super.key});

  @override
  State<AvailableTugasScreen> createState() => _AvailableTugasScreenState();
}

class _AvailableTugasScreenState extends State<AvailableTugasScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<TugasProvider>().loadAvailable();
    });
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<TugasProvider>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tugas Tersedia'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => context.read<TugasProvider>().loadAvailable(),
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: _buildBody(provider),
    );
  }

  Widget _buildBody(TugasProvider provider) {
    if (provider.loadingAvailable) {
      return const Center(child: CircularProgressIndicator());
    }

    if (provider.errorAvailable != null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.wifi_off_rounded,
                color: AppTheme.textSecondary, size: 48),
            const SizedBox(height: 12),
            Text('Gagal memuat',
                style: const TextStyle(color: AppTheme.textSecondary)),
            const SizedBox(height: 16),
            OutlinedButton(
              onPressed: () => context.read<TugasProvider>().loadAvailable(),
              child: const Text('Coba Lagi'),
            ),
          ],
        ),
      );
    }

    if (provider.available.isEmpty) {
      return EmptyState(
        icon: Icons.inbox_rounded,
        title: 'Tidak Ada Tugas Tersedia',
        subtitle: 'Belum ada tugas yang menunggu untuk diambil.',
        onRefresh: () => context.read<TugasProvider>().loadAvailable(),
      );
    }

    return RefreshIndicator(
      onRefresh: () => context.read<TugasProvider>().loadAvailable(),
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: provider.available.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (context, i) {
          final tugas = provider.available[i];
          return TugasCard(
            tugas: tugas,
            onTap: () => context.push('/tugas/${tugas.id}'),
          );
        },
      ),
    );
  }
}
