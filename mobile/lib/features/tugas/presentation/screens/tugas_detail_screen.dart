import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../providers/tugas_provider.dart';
import '../../data/models/tugas_model.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../dashboard/presentation/providers/dashboard_provider.dart';
import '../../../../core/theme/app_theme.dart';
import '../../../../core/utils/formatters.dart';
import '../../../../shared/widgets/status_badge.dart';

class TugasDetailScreen extends StatefulWidget {
  final String id;
  const TugasDetailScreen({super.key, required this.id});

  @override
  State<TugasDetailScreen> createState() => _TugasDetailScreenState();
}

class _TugasDetailScreenState extends State<TugasDetailScreen> {
  TugasModel? _tugas;
  bool _loading = true;
  String? _loadError;
  bool _takenByOther = false;

  @override
  void initState() {
    super.initState();
    _loadDetail();
  }

  Future<void> _loadDetail() async {
    setState(() {
      _loading = true;
      _loadError = null;
    });
    try {
      final result = await context.read<TugasProvider>().getDetail(widget.id);
      if (mounted) {
        setState(() {
          _tugas = result;
          _loading = false;
          if (result == null) _loadError = 'Tugas tidak ditemukan.';
        });
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _loading = false;
          _loadError = e.toString();
        });
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppTheme.surface,
      appBar: AppBar(
        backgroundColor: AppTheme.cardBg,
        elevation: 0,
        scrolledUnderElevation: 1,
        shadowColor: AppTheme.divider,
        leading: GestureDetector(
          onTap: () => context.pop(),
          child: Container(
            margin: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: AppTheme.surface2,
              borderRadius: BorderRadius.circular(11),
              border: Border.all(color: AppTheme.divider),
            ),
            child: const Icon(Icons.arrow_back_ios_new_rounded,
                size: 18, color: AppTheme.textPrimary),
          ),
        ),
        title: Text(
          'Detail Tugas',
          style: GoogleFonts.plusJakartaSans(
            fontSize: 16,
            fontWeight: FontWeight.w700,
            color: AppTheme.textPrimary,
          ),
        ),
      ),
      body: _buildBody(),
      bottomNavigationBar: _tugas != null ? _buildActionBar(_tugas!) : null,
    );
  }

  Widget _buildBody() {
    if (_loading) {
      return const Center(child: CircularProgressIndicator());
    }

    if (_loadError != null || _tugas == null) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(Icons.error_outline_rounded,
                color: AppTheme.textSecondary, size: 48),
            const SizedBox(height: 12),
            Text(_loadError ?? 'Tugas tidak ditemukan.',
                style: GoogleFonts.plusJakartaSans(
                    color: AppTheme.textSecondary)),
            const SizedBox(height: 16),
            SizedBox(
              width: 140,
              child: OutlinedButton(
                  onPressed: _loadDetail,
                  child: const Text('Coba Lagi')),
            ),
          ],
        ),
      );
    }

    final tugas = _tugas!;
    final permintaan = tugas.permintaan;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Action error banner
          Consumer<TugasProvider>(
            builder: (_, provider, __) => provider.actionError != null
                ? Container(
                    margin: const EdgeInsets.only(bottom: 14),
                    padding: const EdgeInsets.all(13),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF2F2),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: const Color(0xFFFECACA)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.error_outline_rounded,
                            color: AppTheme.error, size: 18),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(provider.actionError!,
                              style: GoogleFonts.plusJakartaSans(
                                  color: AppTheme.error, fontSize: 13)),
                        ),
                        GestureDetector(
                          onTap: () => provider.clearActionError(),
                          child: const Icon(Icons.close_rounded,
                              size: 16, color: AppTheme.error),
                        ),
                      ],
                    ),
                  )
                : const SizedBox.shrink(),
          ),

          // Hero card
          _buildHeroCard(tugas, permintaan),
          const SizedBox(height: 12),

          // Note box if catatan exists
          // (Backend doesn't have catatan in permintaan, skip)

          // Items section
          if (permintaan?.items != null &&
              permintaan!.items!.isNotEmpty) ...[
            _SectionHead(
              title: 'Daftar Barang',
              trailing: '${permintaan.items!.length} item',
            ),
            const SizedBox(height: 10),
            _buildItemsCard(permintaan.items!),
            const SizedBox(height: 12),
          ],

          // Timestamps
          _buildInfoCard(
            title: 'Waktu',
            rows: [
              _InfoEntry(label: 'Dibuat', value: formatDateTime(tugas.createdAt)),
              _InfoEntry(label: 'Diperbarui', value: formatDateTime(tugas.updatedAt)),
            ],
          ),

          const SizedBox(height: 100),
        ],
      ),
    );
  }

  Widget _buildHeroCard(TugasModel tugas, PermintaanSummary? permintaan) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cardBg,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.divider),
        boxShadow: const [
          BoxShadow(
            color: Color(0x0D0E1726),
            blurRadius: 4,
            offset: Offset(0, 2),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Top: kode + status + priority indicator
          Row(
            children: [
              Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 9, vertical: 3),
                decoration: BoxDecoration(
                  color: AppTheme.accentSoft,
                  borderRadius: BorderRadius.circular(7),
                ),
                child: Text(
                  permintaan?.kodePermintaan ?? '—',
                  style: GoogleFonts.jetBrainsMono(
                    fontSize: 12.5,
                    fontWeight: FontWeight.w600,
                    color: AppTheme.accentInk,
                  ),
                ),
              ),
              const SizedBox(width: 9),
              StatusBadge(status: tugas.statusTugas, large: true),
            ],
          ),
          const SizedBox(height: 14),

          // Info list
          if (permintaan != null) ...[
            _InfoRow(
              icon: _Avatar(name: permintaan.peminta.nama),
              label: 'Peminta',
              value: permintaan.peminta.nama,
            ),
            _InfoRow(
              icon: _iconBox(Icons.business_outlined),
              label: 'Divisi',
              value: permintaan.peminta.divisi,
              isLast: permintaan.jumlahItem == null,
            ),
            if (permintaan.jumlahItem != null)
              _InfoRow(
                icon: _iconBox(Icons.inventory_2_outlined),
                label: 'Total Barang',
                value: '${permintaan.jumlahItem} item',
                isLast: true,
              ),
          ],
        ],
      ),
    );
  }

  Widget _buildItemsCard(List<PermintaanItemModel> items) {
    return Container(
      decoration: BoxDecoration(
        color: AppTheme.cardBg,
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
        children: items.asMap().entries.map((entry) {
          final i = entry.key;
          final item = entry.value;
          final qty = item.jumlahDisetujui ?? item.jumlahDiminta;
          return Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
            decoration: BoxDecoration(
              border: i < items.length - 1
                  ? const Border(
                      bottom: BorderSide(color: AppTheme.divider2))
                  : null,
            ),
            child: Row(
              children: [
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: AppTheme.surface2,
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(color: AppTheme.divider),
                  ),
                  child: Center(
                    child: Text(
                      '${i + 1}',
                      style: GoogleFonts.jetBrainsMono(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.textSecondary,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        item.barang.namaBarang,
                        style: GoogleFonts.plusJakartaSans(
                          fontSize: 13.5,
                          fontWeight: FontWeight.w700,
                          color: AppTheme.textPrimary,
                        ),
                      ),
                      Text(
                        item.barang.kodeBarang,
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 11.5,
                          color: AppTheme.textSecondary,
                        ),
                      ),
                    ],
                  ),
                ),
                Column(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text(
                      '$qty ${item.barang.satuan}',
                      style: GoogleFonts.jetBrainsMono(
                        fontSize: 14,
                        fontWeight: FontWeight.w800,
                        color: AppTheme.primary,
                      ),
                    ),
                    if (item.jumlahDisetujui != null)
                      Text(
                        'diminta: ${item.jumlahDiminta}',
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 10,
                          color: AppTheme.textSecondary,
                        ),
                      ),
                  ],
                ),
              ],
            ),
          );
        }).toList(),
      ),
    );
  }

  Widget _buildInfoCard({
    required String title,
    required List<_InfoEntry> rows,
  }) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cardBg,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: AppTheme.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: AppTheme.textSecondary,
              )),
          const SizedBox(height: 12),
          ...rows.map((r) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    SizedBox(
                      width: 100,
                      child: Text(r.label,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            color: AppTheme.textSecondary,
                          )),
                    ),
                    Expanded(
                      child: Text(r.value,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 13,
                            fontWeight: FontWeight.w600,
                            color: AppTheme.textPrimary,
                          )),
                    ),
                  ],
                ),
              )),
        ],
      ),
    );
  }

  Widget _buildActionBar(TugasModel tugas) {
    final auth = context.read<AuthProvider>();
    final myId = auth.user?.id;
    final status = tugas.statusTugas;
    final isMine = tugas.petugasId == myId;

    return Consumer<TugasProvider>(
      builder: (context, provider, _) {
        if (provider.actionLoading) {
          return Container(
            height: 80,
            color: AppTheme.cardBg,
            padding: const EdgeInsets.all(16),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const SizedBox(
                  width: 18,
                  height: 18,
                  child: CircularProgressIndicator(strokeWidth: 2),
                ),
                const SizedBox(width: 16),
                Text('Memproses...',
                    style: GoogleFonts.plusJakartaSans(
                        color: AppTheme.textSecondary)),
              ],
            ),
          );
        }

        final buttons = _buildButtons(status, isMine, myId, provider);
        if (buttons.isEmpty) return const SizedBox.shrink();

        return Container(
          padding: EdgeInsets.fromLTRB(
              16, 12, 16, MediaQuery.of(context).padding.bottom + 12),
          decoration: const BoxDecoration(
            color: AppTheme.cardBg,
            border: Border(top: BorderSide(color: AppTheme.divider)),
          ),
          child: Row(
            children: buttons
                .asMap()
                .entries
                .map((e) => Expanded(
                      child: Padding(
                        padding: EdgeInsets.only(left: e.key == 0 ? 0 : 8),
                        child: e.value,
                      ),
                    ))
                .toList(),
          ),
        );
      },
    );
  }

  List<Widget> _buildButtons(
      String status, bool isMine, String? myId, TugasProvider provider) {
    switch (status) {
      case 'MENUNGGU':
        // Sudah diambil petugas lain (409): sembunyikan tombol Ambil Tugas
        if (_takenByOther) return [];
        return [
          ElevatedButton.icon(
            icon: const Icon(Icons.add_task_rounded, size: 18),
            label: const Text('Ambil Tugas'),
            onPressed: () => _onTake(provider),
          ),
        ];
      case 'DIAMBIL':
        if (!isMine) return [];
        return [
          OutlinedButton.icon(
            icon: const Icon(Icons.undo_rounded, size: 18),
            label: const Text('Lepas'),
            style: OutlinedButton.styleFrom(
              foregroundColor: AppTheme.error,
              side: const BorderSide(color: AppTheme.error),
              minimumSize: const Size(0, 50),
            ),
            onPressed: () => _onRelease(provider),
          ),
          ElevatedButton.icon(
            icon: const Icon(Icons.local_shipping_rounded, size: 18),
            label: const Text('Mulai Antar'),
            onPressed: () => _onStartDeliver(provider),
          ),
        ];
      case 'SEDANG_DIANTAR':
        if (!isMine) return [];
        return [
          ElevatedButton.icon(
            icon: const Icon(Icons.check_circle_rounded, size: 18),
            label: const Text('Selesaikan'),
            style: ElevatedButton.styleFrom(
              backgroundColor: AppTheme.ok,
            ),
            onPressed: () => _onComplete(provider),
          ),
        ];
      default:
        return [];
    }
  }

  Future<void> _onTake(TugasProvider provider) async {
    final result = await provider.takeTugas(widget.id);
    if (result != null && mounted) {
      setState(() => _tugas = result);
      context.read<DashboardProvider>().load();
      provider.loadAvailable();
      provider.loadMyTugas();
      _showSnack('Tugas berhasil diambil!');
    } else if (mounted &&
        provider.actionErrorCode == 'TUGAS_ALREADY_TAKEN') {
      // Detail tidak dimuat ulang: GET /tugas/:id akan 404 untuk tugas milik
      // petugas lain. Tetap tampilkan detail + banner, sembunyikan tombol.
      setState(() => _takenByOther = true);
      provider.loadAvailable();
    }
  }

  Future<void> _onRelease(TugasProvider provider) async {
    final confirm = await _showConfirm(
      'Lepas Tugas',
      'Tugas akan dikembalikan ke antrian. Yakin?',
    );
    if (!confirm || !mounted) return;
    final result = await provider.releaseTugas(widget.id);
    if (result != null && mounted) {
      setState(() => _tugas = result);
      context.read<DashboardProvider>().load();
      provider.loadAvailable();
      provider.loadMyTugas();
      _showSnack('Tugas berhasil dilepas.');
    }
  }

  Future<void> _onStartDeliver(TugasProvider provider) async {
    final result = await provider.startDeliver(widget.id);
    if (result != null && mounted) {
      setState(() => _tugas = result);
      provider.loadMyTugas();
      _showSnack('Status: Sedang Diantar.');
    }
  }

  Future<void> _onComplete(TugasProvider provider) async {
    final confirm = await _showConfirm(
      'Selesaikan Tugas',
      'Konfirmasi bahwa barang telah diterima penerima. Aksi ini tidak dapat dibatalkan.',
    );
    if (!confirm || !mounted) return;
    final result = await provider.completeTugas(widget.id);
    if (result != null && mounted) {
      setState(() => _tugas = result);
      context.read<DashboardProvider>().load();
      provider.loadMyTugas();
      provider.loadRiwayat();
      _showSnack('Tugas selesai! Terima kasih.');
    }
  }

  Future<bool> _showConfirm(String title, String message) async {
    final result = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text(title,
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        content: Text(message,
            style: GoogleFonts.plusJakartaSans(color: AppTheme.textSecondary)),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Batal'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Ya, Lanjutkan'),
          ),
        ],
      ),
    );
    return result ?? false;
  }

  void _showSnack(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Text(message,
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w600)),
        behavior: SnackBarBehavior.floating,
        backgroundColor: AppTheme.textPrimary,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(13)),
      ),
    );
  }
}

// Helper widgets

class _Avatar extends StatelessWidget {
  final String name;
  const _Avatar({required this.name});

  @override
  Widget build(BuildContext context) {
    final parts = name.trim().split(RegExp(r'\s+'));
    final initials = parts.length >= 2
        ? '${parts[0][0]}${parts[1][0]}'.toUpperCase()
        : name.isNotEmpty
            ? name[0].toUpperCase()
            : '?';
    return Container(
      width: 34,
      height: 34,
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [AppTheme.primary, Color(0xFF4F7DF3)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(9),
      ),
      child: Center(
        child: Text(
          initials,
          style: GoogleFonts.plusJakartaSans(
            color: Colors.white,
            fontSize: 12,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
    );
  }
}

Widget _iconBox(IconData icon) {
  return Container(
    width: 34,
    height: 34,
    decoration: BoxDecoration(
      color: AppTheme.surface2,
      borderRadius: BorderRadius.circular(9),
    ),
    child: Icon(icon, size: 17, color: AppTheme.textInk2),
  );
}

class _InfoRow extends StatelessWidget {
  final Widget icon;
  final String label;
  final String value;
  final bool isLast;

  const _InfoRow({
    required this.icon,
    required this.label,
    required this.value,
    this.isLast = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 11),
      decoration: isLast
          ? null
          : const BoxDecoration(
              border: Border(bottom: BorderSide(color: AppTheme.divider2))),
      child: Row(
        children: [
          icon,
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(label,
                    style: GoogleFonts.plusJakartaSans(
                        fontSize: 11.5, color: AppTheme.textSecondary)),
                const SizedBox(height: 1),
                Text(value,
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 13.5,
                      fontWeight: FontWeight.w600,
                      color: AppTheme.textPrimary,
                    )),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoEntry {
  final String label;
  final String value;
  const _InfoEntry({required this.label, required this.value});
}

class _SectionHead extends StatelessWidget {
  final String title;
  final String? trailing;

  const _SectionHead({required this.title, this.trailing});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Text(title,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 14.5,
              fontWeight: FontWeight.w700,
              color: AppTheme.textPrimary,
            )),
        if (trailing != null) ...[
          const SizedBox(width: 8),
          Text(trailing!,
              style: GoogleFonts.jetBrainsMono(
                fontSize: 12,
                color: AppTheme.textSecondary,
              )),
        ],
      ],
    );
  }
}
