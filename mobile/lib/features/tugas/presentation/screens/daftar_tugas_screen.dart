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

class DaftarTugasScreen extends StatefulWidget {
  const DaftarTugasScreen({super.key});

  @override
  State<DaftarTugasScreen> createState() => _DaftarTugasScreenState();
}

class _DaftarTugasScreenState extends State<DaftarTugasScreen> {
  int _tab = 0; // 0 = Tersedia, 1 = Tugas Saya

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final p = context.read<TugasProvider>();
      p.loadAvailable();
      p.loadMyTugas();
    });
  }

  Future<void> _refresh() async {
    final p = context.read<TugasProvider>();
    if (_tab == 0) {
      await p.loadAvailable();
    } else {
      await p.loadMyTugas();
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.read<AuthProvider>();
    final provider = context.watch<TugasProvider>();

    final tersedia = provider.available;
    final mine = provider.myTugas;

    return Scaffold(
      backgroundColor: AppTheme.surface,
      appBar: AppHeader(subtitle: 'Daftar Tugas', auth: auth),
      body: Column(
        children: [
          // Segmented control
          Container(
            color: AppTheme.cardBg,
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: Container(
              decoration: BoxDecoration(
                color: AppTheme.surface2,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: AppTheme.divider),
              ),
              padding: const EdgeInsets.all(4),
              child: Row(
                children: [
                  _SegBtn(
                    label: 'Tersedia',
                    count: tersedia.length,
                    active: _tab == 0,
                    onTap: () => setState(() => _tab = 0),
                  ),
                  _SegBtn(
                    label: 'Tugas Saya',
                    count: mine.length,
                    active: _tab == 1,
                    onTap: () => setState(() => _tab = 1),
                  ),
                ],
              ),
            ),
          ),
          // List
          Expanded(child: _buildBody(provider, tersedia, mine)),
        ],
      ),
    );
  }

  Widget _buildBody(
      TugasProvider provider, List tersedia, List mine) {
    final loading =
        _tab == 0 ? provider.loadingAvailable : provider.loadingMyTugas;
    final error = _tab == 0 ? provider.errorAvailable : provider.errorMyTugas;
    final list = _tab == 0 ? tersedia : mine;

    if (loading && list.isEmpty) {
      return const Center(child: CircularProgressIndicator());
    }

    if (error != null && list.isEmpty) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.wifi_off_rounded,
                color: AppTheme.textSecondary, size: 48),
            const SizedBox(height: 12),
            Text('Gagal memuat',
                style: GoogleFonts.plusJakartaSans(
                    color: AppTheme.textSecondary)),
            const SizedBox(height: 16),
            SizedBox(
              width: 140,
              child: OutlinedButton(
                onPressed: _refresh,
                child: const Text('Coba Lagi'),
              ),
            ),
          ],
        ),
      );
    }

    if (list.isEmpty) {
      return EmptyState(
        icon: _tab == 0 ? Icons.inbox_rounded : Icons.layers_rounded,
        title: _tab == 0
            ? 'Tidak Ada Tugas Tersedia'
            : 'Belum Ada Tugas Diambil',
        subtitle: _tab == 0
            ? 'Permintaan ATK yang masuk akan muncul di sini.'
            : 'Ambil tugas dari tab Tersedia untuk mulai memproses.',
        onRefresh: _refresh,
      );
    }

    return RefreshIndicator(
      onRefresh: _refresh,
      color: AppTheme.primary,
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
    );
  }
}

class _SegBtn extends StatelessWidget {
  final String label;
  final int count;
  final bool active;
  final VoidCallback onTap;

  const _SegBtn({
    required this.label,
    required this.count,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 180),
          height: 38,
          decoration: BoxDecoration(
            color: active ? AppTheme.cardBg : Colors.transparent,
            borderRadius: BorderRadius.circular(9),
            boxShadow: active
                ? [
                    BoxShadow(
                      color: Colors.black.withValues(alpha: 0.08),
                      blurRadius: 4,
                      offset: const Offset(0, 1),
                    ),
                  ]
                : null,
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Text(
                label,
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: active ? AppTheme.textPrimary : AppTheme.textSecondary,
                ),
              ),
              const SizedBox(width: 7),
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                decoration: BoxDecoration(
                  color: active ? AppTheme.primary : AppTheme.divider,
                  borderRadius: BorderRadius.circular(999),
                ),
                child: Text(
                  count.toString(),
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: active ? Colors.white : AppTheme.textInk2,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
