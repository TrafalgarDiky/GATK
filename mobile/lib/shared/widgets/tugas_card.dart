import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../features/tugas/data/models/tugas_model.dart';
import '../../core/theme/app_theme.dart';
import '../../core/utils/formatters.dart';
import 'status_badge.dart';

class TugasCard extends StatelessWidget {
  final TugasModel tugas;
  final VoidCallback onTap;

  const TugasCard({super.key, required this.tugas, required this.onTap});

  @override
  Widget build(BuildContext context) {
    final permintaan = tugas.permintaan;
    final isActive = tugas.statusTugas == 'DIAMBIL' ||
        tugas.statusTugas == 'SEDANG_DIANTAR';

    return Material(
      color: AppTheme.cardBg,
      borderRadius: BorderRadius.circular(15),
      child: InkWell(
        onTap: onTap,
        borderRadius: BorderRadius.circular(15),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(15),
            border: Border(
              left: tugas.statusTugas == 'DIAMBIL' ||
                      tugas.statusTugas == 'SEDANG_DIANTAR'
                  ? const BorderSide(color: AppTheme.primary, width: 3)
                  : BorderSide.none,
            ),
          ),
          child: Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(15),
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
                // Top row: kode badge + status + time
                Row(
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: AppTheme.accentSoft,
                        borderRadius: BorderRadius.circular(7),
                      ),
                      child: Text(
                        permintaan?.kodePermintaan ?? '—',
                        style: GoogleFonts.jetBrainsMono(
                          fontSize: 12,
                          fontWeight: FontWeight.w600,
                          color: AppTheme.accentInk,
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    StatusBadge(status: tugas.statusTugas),
                    const Spacer(),
                    Text(
                      formatTimeAgo(tugas.updatedAt),
                      style: GoogleFonts.jetBrainsMono(
                        fontSize: 11,
                        color: AppTheme.textFaint,
                      ),
                    ),
                  ],
                ),
                if (permintaan != null) ...[
                  const SizedBox(height: 11),
                  // Requester row with avatar
                  Row(
                    children: [
                      _Avatar(name: permintaan.peminta.nama),
                      const SizedBox(width: 11),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              permintaan.peminta.nama,
                              style: GoogleFonts.plusJakartaSans(
                                fontSize: 14,
                                fontWeight: FontWeight.w700,
                                color: AppTheme.textPrimary,
                              ),
                              overflow: TextOverflow.ellipsis,
                            ),
                            const SizedBox(height: 2),
                            Row(
                              children: [
                                const Icon(Icons.business_outlined,
                                    size: 13,
                                    color: AppTheme.textSecondary),
                                const SizedBox(width: 4),
                                Expanded(
                                  child: Text(
                                    tugas.lokasiTujuan != null
                                        ? '${permintaan.peminta.divisi} · ${tugas.lokasiTujuan}'
                                        : permintaan.peminta.divisi,
                                    style: GoogleFonts.plusJakartaSans(
                                      fontSize: 12,
                                      color: AppTheme.textSecondary,
                                    ),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                  if (permintaan.items != null &&
                      permintaan.items!.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    // Item chips
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: [
                        ...permintaan.items!.take(3).map((it) => _ItemChip(
                              qty: it.jumlahDisetujui ?? it.jumlahDiminta,
                              name: it.barang.namaBarang,
                            )),
                        if (permintaan.items!.length > 3)
                          _ItemChip(
                              qty: null,
                              name:
                                  '+${permintaan.items!.length - 3} lainnya'),
                      ],
                    ),
                  ] else if (permintaan.jumlahItem != null) ...[
                    const SizedBox(height: 10),
                    Row(
                      children: [
                        const Icon(Icons.inventory_2_outlined,
                            size: 13, color: AppTheme.textSecondary),
                        const SizedBox(width: 4),
                        Text(
                          '${permintaan.jumlahItem} item',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            color: AppTheme.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ],
                ],
                const SizedBox(height: 11),
                // Footer
                Container(
                  padding: const EdgeInsets.only(top: 11),
                  decoration: const BoxDecoration(
                    border: Border(
                        top: BorderSide(color: AppTheme.divider2)),
                  ),
                  child: Row(
                    children: [
                      if (isActive) ...[
                        Text(
                          'Sedang diproses',
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 12,
                            color: AppTheme.primary,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(width: 4),
                        const Icon(Icons.chevron_right_rounded,
                            size: 15, color: AppTheme.primary),
                      ] else ...[
                        const Icon(Icons.access_time_rounded,
                            size: 13, color: AppTheme.textSecondary),
                        const SizedBox(width: 4),
                        Text(
                          formatTimeAgo(tugas.updatedAt),
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11,
                            color: AppTheme.textSecondary,
                          ),
                        ),
                      ],
                      const Spacer(),
                      const Icon(Icons.chevron_right_rounded,
                          size: 18, color: AppTheme.textFaint),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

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
      width: 38,
      height: 38,
      decoration: BoxDecoration(
        gradient: const LinearGradient(
          colors: [AppTheme.primary, Color(0xFF4F7DF3)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(11),
      ),
      child: Center(
        child: Text(
          initials,
          style: GoogleFonts.plusJakartaSans(
            color: Colors.white,
            fontSize: 13,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
    );
  }
}

class _ItemChip extends StatelessWidget {
  final int? qty;
  final String name;

  const _ItemChip({required this.qty, required this.name});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(
        color: AppTheme.surface2,
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: AppTheme.divider),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (qty != null) ...[
            Text(
              qty.toString(),
              style: GoogleFonts.jetBrainsMono(
                fontSize: 11,
                fontWeight: FontWeight.w600,
                color: AppTheme.accentInk,
              ),
            ),
            const SizedBox(width: 4),
          ],
          Text(
            name,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11.5,
              fontWeight: FontWeight.w600,
              color: AppTheme.textInk2,
            ),
          ),
        ],
      ),
    );
  }
}
