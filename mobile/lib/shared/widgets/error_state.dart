import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/network/api_error.dart';
import '../../core/theme/app_theme.dart';

/// Tampilan gagal memuat data. Ikon & pesan menyesuaikan jenis error, supaya
/// masalah akun (mis. wajib ganti password) tidak dikira masalah jaringan.
class ErrorState extends StatelessWidget {
  final Object? error;
  final VoidCallback onRetry;

  const ErrorState({super.key, required this.error, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    final info = ApiErrorInfo.from(error);

    final (IconData icon, String title, String subtitle) = switch (info.kind) {
      ApiErrorKind.network => (
          Icons.wifi_off_rounded,
          'Tidak dapat terhubung ke server',
          'Periksa koneksi internet Anda,\nlalu coba lagi.',
        ),
      ApiErrorKind.passwordChangeRequired => (
          Icons.lock_reset_rounded,
          'Ganti password terlebih dahulu',
          'Akun Anda masih memakai password sementara.\nBuat password baru untuk membuka menu ini.',
        ),
      ApiErrorKind.forbidden => (
          Icons.lock_outline_rounded,
          'Akses ditolak',
          'Akun Anda tidak memiliki akses ke menu ini.\nHubungi admin.',
        ),
      ApiErrorKind.server => (
          Icons.error_outline_rounded,
          'Terjadi kesalahan di server',
          'Coba lagi beberapa saat lagi.',
        ),
      ApiErrorKind.unknown => (
          Icons.error_outline_rounded,
          'Gagal memuat data',
          'Coba lagi beberapa saat lagi.',
        ),
    };

    final isPassword = info.kind == ApiErrorKind.passwordChangeRequired;

    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 58,
              height: 58,
              decoration: BoxDecoration(
                color: isPassword ? AppTheme.statusMenungguBg : AppTheme.cardBg,
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color:
                      isPassword ? const Color(0xFFFDE68A) : AppTheme.divider,
                ),
              ),
              child: Icon(
                icon,
                size: 26,
                color: isPassword
                    ? AppTheme.statusMenungguText
                    : AppTheme.textSecondary,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              title,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 15,
                fontWeight: FontWeight.w700,
                color: AppTheme.textPrimary,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 6),
            Text(
              subtitle,
              style: GoogleFonts.plusJakartaSans(
                fontSize: 13,
                color: AppTheme.textSecondary,
                height: 1.5,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 20),
            SizedBox(
              width: 170,
              child: isPassword
                  ? ElevatedButton.icon(
                      icon: const Icon(Icons.key_rounded, size: 16),
                      label: const Text('Ganti Password'),
                      onPressed: () => context.go('/ganti-password'),
                    )
                  : OutlinedButton.icon(
                      icon: const Icon(Icons.refresh_rounded, size: 16),
                      label: const Text('Coba Lagi'),
                      onPressed: onRetry,
                    ),
            ),
          ],
        ),
      ),
    );
  }
}
