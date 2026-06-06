import 'package:intl/intl.dart';
import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

String formatDateTime(String isoString) {
  try {
    final dt = DateTime.parse(isoString).toLocal();
    return DateFormat('dd MMM yyyy, HH:mm', 'id_ID').format(dt);
  } catch (_) {
    return isoString;
  }
}

String formatDate(String isoString) {
  try {
    final dt = DateTime.parse(isoString).toLocal();
    return DateFormat('dd MMM yyyy', 'id_ID').format(dt);
  } catch (_) {
    return isoString;
  }
}

String formatTimeAgo(String isoString) {
  try {
    final dt = DateTime.parse(isoString).toLocal();
    final diff = DateTime.now().difference(dt);
    if (diff.inMinutes < 1) return 'Baru saja';
    if (diff.inHours < 1) return '${diff.inMinutes} menit lalu';
    if (diff.inDays < 1) return '${diff.inHours} jam lalu';
    if (diff.inDays < 30) return '${diff.inDays} hari lalu';
    return formatDate(isoString);
  } catch (_) {
    return isoString;
  }
}

String statusTugasLabel(String status) {
  const labels = {
    'MENUNGGU': 'Tersedia',
    'DIAMBIL': 'Diproses',
    'SEDANG_DIANTAR': 'Sedang Diantar',
    'SELESAI': 'Selesai',
  };
  return labels[status] ?? status;
}

Color statusTugasBgColor(String status) {
  switch (status) {
    case 'MENUNGGU':
      return AppTheme.statusMenungguBg;
    case 'DIAMBIL':
      return AppTheme.statusDiambilBg;
    case 'SEDANG_DIANTAR':
      return AppTheme.statusSedangDiantarBg;
    case 'SELESAI':
      return AppTheme.statusSelesaiBg;
    default:
      return const Color(0xFFE2E8F0);
  }
}

Color statusTugasTextColor(String status) {
  switch (status) {
    case 'MENUNGGU':
      return AppTheme.statusMenungguText;
    case 'DIAMBIL':
      return AppTheme.statusDiambilText;
    case 'SEDANG_DIANTAR':
      return AppTheme.statusSedangDiantarText;
    case 'SELESAI':
      return AppTheme.statusSelesaiText;
    default:
      return AppTheme.textSecondary;
  }
}

String errorMessage(dynamic error) {
  if (error == null) return 'Terjadi kesalahan.';
  final msg = error.toString();
  if (msg.contains('SocketException') || msg.contains('Connection refused')) {
    return 'Tidak dapat terhubung ke server.';
  }
  if (msg.contains('TimeoutException') || msg.contains('timed out')) {
    return 'Koneksi timeout. Coba lagi.';
  }
  return msg.replaceAll('Exception: ', '').replaceAll('DioException: ', '');
}
