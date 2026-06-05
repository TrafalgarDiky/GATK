import 'package:flutter/material.dart';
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

    return InkWell(
      onTap: onTap,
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
                    style: Theme.of(context).textTheme.titleMedium,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
                const SizedBox(width: 8),
                StatusBadge(status: tugas.statusTugas),
              ],
            ),
            if (permintaan != null) ...[
              const SizedBox(height: 10),
              Row(
                children: [
                  const Icon(Icons.person_outline_rounded,
                      size: 14, color: AppTheme.textSecondary),
                  const SizedBox(width: 4),
                  Expanded(
                    child: Text(
                      permintaan.peminta.nama,
                      style: Theme.of(context).textTheme.bodySmall,
                      overflow: TextOverflow.ellipsis,
                    ),
                  ),
                  const SizedBox(width: 8),
                  const Icon(Icons.business_outlined,
                      size: 14, color: AppTheme.textSecondary),
                  const SizedBox(width: 4),
                  Text(
                    permintaan.peminta.divisi,
                    style: Theme.of(context).textTheme.bodySmall,
                  ),
                ],
              ),
              if (permintaan.jumlahItem != null) ...[
                const SizedBox(height: 6),
                Row(
                  children: [
                    const Icon(Icons.inventory_2_outlined,
                        size: 14, color: AppTheme.textSecondary),
                    const SizedBox(width: 4),
                    Text(
                      '${permintaan.jumlahItem} item',
                      style: Theme.of(context).textTheme.bodySmall,
                    ),
                    if (tugas.lokasiTujuan != null) ...[
                      const SizedBox(width: 12),
                      const Icon(Icons.location_on_outlined,
                          size: 14, color: AppTheme.textSecondary),
                      const SizedBox(width: 4),
                      Expanded(
                        child: Text(
                          tugas.lokasiTujuan!,
                          style: Theme.of(context).textTheme.bodySmall,
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ],
                ),
              ],
            ],
            const SizedBox(height: 10),
            Row(
              children: [
                const Icon(Icons.access_time_rounded,
                    size: 13, color: AppTheme.textSecondary),
                const SizedBox(width: 4),
                Text(
                  formatTimeAgo(tugas.updatedAt),
                  style: Theme.of(context)
                      .textTheme
                      .bodySmall
                      ?.copyWith(fontSize: 11),
                ),
                const Spacer(),
                const Icon(Icons.chevron_right_rounded,
                    size: 18, color: AppTheme.textSecondary),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
