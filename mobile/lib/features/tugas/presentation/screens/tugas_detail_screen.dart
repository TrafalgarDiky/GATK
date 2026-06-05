import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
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
      final result =
          await context.read<TugasProvider>().getDetail(widget.id);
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
      appBar: AppBar(
        title: const Text('Detail Tugas'),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_new_rounded),
          onPressed: () => context.pop(),
        ),
      ),
      body: _buildBody(),
      bottomNavigationBar:
          _tugas != null ? _buildActionBar(_tugas!) : null,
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
                style:
                    const TextStyle(color: AppTheme.textSecondary)),
            const SizedBox(height: 16),
            OutlinedButton(
              onPressed: _loadDetail,
              child: const Text('Coba Lagi'),
            ),
          ],
        ),
      );
    }

    final tugas = _tugas!;
    final permintaan = tugas.permintaan;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Action error banner
          Consumer<TugasProvider>(
            builder: (_, provider, __) => provider.actionError != null
                ? Container(
                    margin: const EdgeInsets.only(bottom: 16),
                    padding: const EdgeInsets.all(14),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFEF2F2),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                          color: const Color(0xFFFECACA)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.error_outline_rounded,
                            color: AppTheme.error, size: 18),
                        const SizedBox(width: 10),
                        Expanded(
                          child: Text(
                            provider.actionError!,
                            style: const TextStyle(
                                color: AppTheme.error,
                                fontSize: 13),
                          ),
                        ),
                        GestureDetector(
                          onTap: () =>
                              provider.clearActionError(),
                          child: const Icon(Icons.close_rounded,
                              size: 16,
                              color: AppTheme.error),
                        ),
                      ],
                    ),
                  )
                : const SizedBox.shrink(),
          ),

          // Status card
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: AppTheme.cardBg,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: AppTheme.divider),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'Status Tugas',
                        style: Theme.of(context).textTheme.bodySmall,
                      ),
                      const SizedBox(height: 6),
                      StatusBadge(
                          status: tugas.statusTugas, large: true),
                    ],
                  ),
                ),
                if (tugas.lokasiTujuan != null) ...[
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.end,
                    children: [
                      Text('Lokasi',
                          style: Theme.of(context).textTheme.bodySmall),
                      const SizedBox(height: 6),
                      Row(
                        children: [
                          const Icon(Icons.location_on_outlined,
                              size: 14,
                              color: AppTheme.primary),
                          const SizedBox(width: 4),
                          Text(
                            tugas.lokasiTujuan!,
                            style: Theme.of(context)
                                .textTheme
                                .titleMedium
                                ?.copyWith(fontSize: 13),
                          ),
                        ],
                      ),
                    ],
                  ),
                ],
              ],
            ),
          ),

          const SizedBox(height: 12),

          // Permintaan info
          if (permintaan != null) ...[
            _InfoCard(
              title: 'Informasi Permintaan',
              children: [
                _InfoRow(
                    label: 'Kode',
                    value: permintaan.kodePermintaan),
                _InfoRow(
                    label: 'Peminta',
                    value: permintaan.peminta.nama),
                _InfoRow(
                    label: 'Divisi',
                    value: permintaan.peminta.divisi),
                _InfoRow(
                    label: 'Status Admin',
                    value: permintaan.statusAdmin),
                if (permintaan.jumlahItem != null)
                  _InfoRow(
                      label: 'Jumlah Item',
                      value: '${permintaan.jumlahItem} item'),
              ],
            ),
            const SizedBox(height: 12),
          ],

          // Items list
          if (permintaan?.items != null &&
              permintaan!.items!.isNotEmpty) ...[
            _ItemsCard(items: permintaan.items!),
            const SizedBox(height: 12),
          ],

          // Timestamps
          _InfoCard(
            title: 'Waktu',
            children: [
              _InfoRow(
                  label: 'Dibuat',
                  value: formatDateTime(tugas.createdAt)),
              _InfoRow(
                  label: 'Diperbarui',
                  value: formatDateTime(tugas.updatedAt)),
            ],
          ),

          const SizedBox(height: 100),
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
            child: const Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                CircularProgressIndicator(),
                SizedBox(width: 16),
                Text('Memproses...'),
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
                        padding: EdgeInsets.only(
                            left: e.key == 0 ? 0 : 8),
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
              backgroundColor: const Color(0xFF059669),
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
      _showSnack('Status diperbarui: Sedang Diantar.');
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
        title: Text(title),
        content: Text(message),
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
        content: Text(message),
        behavior: SnackBarBehavior.floating,
        shape:
            RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
      ),
    );
  }
}

// Helper widgets

class _InfoCard extends StatelessWidget {
  final String title;
  final List<Widget> children;

  const _InfoCard({required this.title, required this.children});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cardBg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title,
              style: Theme.of(context)
                  .textTheme
                  .titleMedium
                  ?.copyWith(fontSize: 13, color: AppTheme.textSecondary)),
          const SizedBox(height: 12),
          ...children,
        ],
      ),
    );
  }
}

class _InfoRow extends StatelessWidget {
  final String label;
  final String value;

  const _InfoRow({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 110,
            child: Text(label,
                style: Theme.of(context).textTheme.bodySmall),
          ),
          Expanded(
            child: Text(
              value,
              style: Theme.of(context)
                  .textTheme
                  .bodyMedium
                  ?.copyWith(fontWeight: FontWeight.w500),
            ),
          ),
        ],
      ),
    );
  }
}

class _ItemsCard extends StatelessWidget {
  final List<PermintaanItemModel> items;

  const _ItemsCard({required this.items});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.cardBg,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: AppTheme.divider),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Daftar Barang (${items.length} item)',
            style: Theme.of(context)
                .textTheme
                .titleMedium
                ?.copyWith(fontSize: 13, color: AppTheme.textSecondary),
          ),
          const SizedBox(height: 12),
          ...items.asMap().entries.map((e) {
            final i = e.key;
            final item = e.value;
            return Column(
              children: [
                if (i > 0)
                  const Divider(height: 16),
                Row(
                  children: [
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(
                        color: AppTheme.surface,
                        borderRadius: BorderRadius.circular(6),
                        border: Border.all(color: AppTheme.divider),
                      ),
                      child: Center(
                        child: Text(
                          '${i + 1}',
                          style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                              color: AppTheme.textSecondary),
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
                            style: Theme.of(context)
                                .textTheme
                                .bodyMedium
                                ?.copyWith(
                                    fontWeight: FontWeight.w500),
                          ),
                          Text(
                            item.barang.kodeBarang,
                            style: Theme.of(context)
                                .textTheme
                                .bodySmall,
                          ),
                        ],
                      ),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text(
                          item.jumlahDisetujui != null
                              ? '${item.jumlahDisetujui} ${item.barang.satuan}'
                              : '${item.jumlahDiminta} ${item.barang.satuan}',
                          style: Theme.of(context)
                              .textTheme
                              .titleMedium
                              ?.copyWith(
                                  fontSize: 13,
                                  color: AppTheme.primary),
                        ),
                        if (item.jumlahDisetujui != null)
                          Text(
                            'diminta: ${item.jumlahDiminta}',
                            style: Theme.of(context)
                                .textTheme
                                .bodySmall
                                ?.copyWith(fontSize: 10),
                          ),
                      ],
                    ),
                  ],
                ),
              ],
            );
          }),
        ],
      ),
    );
  }
}
