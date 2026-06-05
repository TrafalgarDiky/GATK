import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../providers/tugas_provider.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/tugas_card.dart';
import '../../../../shared/widgets/empty_state.dart';

class MyTugasScreen extends StatefulWidget {
  const MyTugasScreen({super.key});

  @override
  State<MyTugasScreen> createState() => _MyTugasScreenState();
}

class _MyTugasScreenState extends State<MyTugasScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<TugasProvider>().loadMyTugas();
    });
  }

  @override
  Widget build(BuildContext context) {
    final provider = context.watch<TugasProvider>();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tugas Saya'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh_rounded),
            onPressed: () => context.read<TugasProvider>().loadMyTugas(),
            tooltip: 'Refresh',
          ),
        ],
      ),
      body: _buildBody(provider),
    );
  }

  Widget _buildBody(TugasProvider provider) {
    if (provider.loadingMyTugas) {
      return const Center(child: CircularProgressIndicator());
    }

    if (provider.errorMyTugas != null) {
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
              onPressed: () => context.read<TugasProvider>().loadMyTugas(),
              child: const Text('Coba Lagi'),
            ),
          ],
        ),
      );
    }

    if (provider.myTugas.isEmpty) {
      return EmptyState(
        icon: Icons.local_shipping_rounded,
        title: 'Tidak Ada Tugas Aktif',
        subtitle: 'Ambil tugas dari daftar tugas tersedia.',
        onRefresh: () => context.read<TugasProvider>().loadMyTugas(),
      );
    }

    return RefreshIndicator(
      onRefresh: () => context.read<TugasProvider>().loadMyTugas(),
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: provider.myTugas.length,
        separatorBuilder: (_, __) => const SizedBox(height: 8),
        itemBuilder: (context, i) {
          final tugas = provider.myTugas[i];
          return TugasCard(
            tugas: tugas,
            onTap: () => context.push('/tugas/${tugas.id}'),
          );
        },
      ),
    );
  }
}
