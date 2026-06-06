import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../providers/tugas_provider.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../shared/widgets/empty_state.dart';
import '../../../../shared/widgets/status_badge.dart';
import '../../../../shared/widgets/app_header.dart';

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
    final auth = context.read<AuthProvider>();
    final provider = context.watch<TugasProvider>();

    return Scaffold(
      backgroundColor: AppTheme.surface,
      appBar: AppHeader(subtitle: 'Riwayat Tugas', auth: auth),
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
            Text('Gagal memuat',
                style: GoogleFonts.plusJakartaSans(
                    color: AppTheme.textSecondary)),
            const SizedBox(height: 16),
            SizedBox(
              width: 140,
              child: OutlinedButton(
                onPressed: () => context.read<TugasProvider>().loadRiwayat(),
                child: const Text('Coba Lagi'),
              ),
            ),
          ],
        ),
      );
    }

    if (provider.riwayat.isEmpty) {
      return EmptyState(
        icon: Icons.history_rounded,
        title: 'Belum Ada Riwayat',
        subtitle: 'Tugas yang sudah selesai\nakan tercatat di sini.',
        onRefresh: () => context.read<TugasProvider>().loadRiwayat(),
      );
    }

    // Group by date
    final byDay = <String, List>{};
    for (final t in provider.riwayat) {
      final day = formatDate(t.updatedAt);
      (byDay[day] ??= []).add(t);
    }

    return RefreshIndicator(
      onRefresh: () => context.read<TugasProvider>().loadRiwayat(),
      color: AppTheme.primary,
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(16, 18, 16, 4),
            sliver: SliverToBoxAdapter(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Riwayat Tugas',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 21,
                      fontWeight: FontWeight.w800,
                      color: AppTheme.textPrimary,
                      letterSpacing: -0.4,
                    ),
                  ),
                  const SizedBox(height: 2),
                  Text(
                    '${provider.riwayat.length} tugas telah diselesaikan.',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13,
                      color: AppTheme.textSecondary,
                    ),
                  ),
                ],
              ),
            ),
          ),
          ...byDay.entries.expand((entry) => [
                SliverPadding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 6),
                  sliver: SliverToBoxAdapter(
                    child: Text(
                      entry.key,
                      style: GoogleFonts.plusJakartaSans(
                        fontSize: 13,
                        color: AppTheme.textSecondary,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),
                ),
                SliverPadding(
                  padding: const EdgeInsets.symmetric(horizontal: 16),
                  sliver: SliverList(
                    delegate: SliverChildBuilderDelegate(
                      (context, i) {
                        final tugas = entry.value[i];
                        final permintaan = tugas.permintaan;
                        return Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: Material(
                            color: AppTheme.cardBg,
                            borderRadius: BorderRadius.circular(14),
                            child: InkWell(
                              onTap: () =>
                                  context.push('/tugas/${tugas.id}'),
                              borderRadius: BorderRadius.circular(14),
                              child: Container(
                                padding: const EdgeInsets.all(14),
                                decoration: BoxDecoration(
                                  borderRadius: BorderRadius.circular(14),
                                  border:
                                      Border.all(color: AppTheme.divider),
                                  boxShadow: const [
                                    BoxShadow(
                                      color: Color(0x0D0E1726),
                                      blurRadius: 3,
                                      offset: Offset(0, 1),
                                    ),
                                  ],
                                ),
                                child: Column(
                                  crossAxisAlignment:
                                      CrossAxisAlignment.start,
                                  children: [
                                    Row(
                                      children: [
                                        Container(
                                          padding:
                                              const EdgeInsets.symmetric(
                                                  horizontal: 8,
                                                  vertical: 3),
                                          decoration: BoxDecoration(
                                            color: AppTheme.accentSoft,
                                            borderRadius:
                                                BorderRadius.circular(7),
                                          ),
                                          child: Text(
                                            permintaan?.kodePermintaan ??
                                                '—',
                                            style: GoogleFonts.jetBrainsMono(
                                              fontSize: 12,
                                              fontWeight: FontWeight.w600,
                                              color: AppTheme.accentInk,
                                            ),
                                          ),
                                        ),
                                        const SizedBox(width: 8),
                                        StatusBadge(
                                            status: tugas.statusTugas),
                                        const Spacer(),
                                        const Icon(
                                            Icons.chevron_right_rounded,
                                            size: 18,
                                            color: AppTheme.textFaint),
                                      ],
                                    ),
                                    if (permintaan != null) ...[
                                      const SizedBox(height: 10),
                                      Row(
                                        children: [
                                          const Icon(
                                              Icons.person_outline_rounded,
                                              size: 13,
                                              color: AppTheme.textSecondary),
                                          const SizedBox(width: 4),
                                          Text(
                                            permintaan.peminta.nama,
                                            style:
                                                GoogleFonts.plusJakartaSans(
                                              fontSize: 12,
                                              color: AppTheme.textSecondary,
                                            ),
                                          ),
                                          const SizedBox(width: 12),
                                          const Icon(
                                              Icons.business_outlined,
                                              size: 13,
                                              color: AppTheme.textSecondary),
                                          const SizedBox(width: 4),
                                          Expanded(
                                            child: Text(
                                              permintaan.peminta.divisi,
                                              style: GoogleFonts
                                                  .plusJakartaSans(
                                                fontSize: 12,
                                                color: AppTheme.textSecondary,
                                              ),
                                              overflow: TextOverflow.ellipsis,
                                            ),
                                          ),
                                        ],
                                      ),
                                    ],
                                    const SizedBox(height: 10),
                                    Row(
                                      children: [
                                        const Icon(
                                            Icons.check_circle_outline_rounded,
                                            size: 13,
                                            color: AppTheme.statusSelesaiText),
                                        const SizedBox(width: 4),
                                        Text(
                                          'Selesai ${formatTimeAgo(tugas.updatedAt)}',
                                          style: GoogleFonts.plusJakartaSans(
                                            fontSize: 11.5,
                                            color: AppTheme.statusSelesaiText,
                                            fontWeight: FontWeight.w600,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        );
                      },
                      childCount: entry.value.length,
                    ),
                  ),
                ),
              ]),
          const SliverPadding(padding: EdgeInsets.only(bottom: 16)),
        ],
      ),
    );
  }
}
