import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../providers/tugas_provider.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../shared/widgets/tugas_card.dart';
import '../../../../shared/widgets/empty_state.dart';
import '../../../../shared/widgets/app_header.dart';
import '../../../../shared/widgets/error_state.dart';

class ProsesTugasScreen extends StatefulWidget {
  const ProsesTugasScreen({super.key});

  @override
  State<ProsesTugasScreen> createState() => _ProsesTugasScreenState();
}

class _ProsesTugasScreenState extends State<ProsesTugasScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      context.read<TugasProvider>().loadMyTugas();
    });
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.read<AuthProvider>();
    final provider = context.watch<TugasProvider>();

    return Scaffold(
      backgroundColor: AppTheme.surface,
      appBar: AppHeader(subtitle: 'Proses Tugas', auth: auth),
      body: _buildBody(provider),
    );
  }

  Widget _buildBody(TugasProvider provider) {
    if (provider.loadingMyTugas) {
      return const Center(child: CircularProgressIndicator());
    }

    if (provider.errorMyTugas != null) {
      return ErrorState(
          error: provider.errorMyTugas,
          onRetry: () => context.read<TugasProvider>().loadMyTugas());
    }

    final list = provider.myTugas;

    if (list.isEmpty) {
      return EmptyState(
        icon: Icons.layers_outlined,
        title: 'Tidak Ada Tugas Berjalan',
        subtitle:
            'Ambil tugas dari Daftar Tugas\nuntuk mulai menyiapkan barang.',
        onRefresh: () => context.read<TugasProvider>().loadMyTugas(),
      );
    }

    return RefreshIndicator(
      onRefresh: () => context.read<TugasProvider>().loadMyTugas(),
      color: AppTheme.primary,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 18, 16, 4),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Proses Tugas',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 21,
                    fontWeight: FontWeight.w800,
                    color: AppTheme.textPrimary,
                    letterSpacing: -0.4,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  'Tugas yang sedang Anda siapkan di gudang.',
                  style: GoogleFonts.plusJakartaSans(
                    fontSize: 13,
                    color: AppTheme.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          Expanded(
            child: ListView.separated(
              padding: const EdgeInsets.all(16),
              itemCount: list.length,
              separatorBuilder: (_, __) => const SizedBox(height: 10),
              itemBuilder: (context, i) {
                final tugas = list[i];
                return TugasCard(
                  tugas: tugas,
                  onTap: () => context.push('/tugas/${tugas.id}'),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
