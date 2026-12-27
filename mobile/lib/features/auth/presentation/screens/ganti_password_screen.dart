import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../../core/network/api_error.dart';
import '../../../../core/theme/app_theme.dart';
import '../providers/auth_provider.dart';

/// Layar wajib ganti password untuk akun dengan password sementara
/// (mustChangePassword = true, dibuat / di-reset oleh Admin).
///
/// Backend memblokir semua endpoint kerja dengan 403 PASSWORD_CHANGE_REQUIRED
/// sampai password diganti, jadi menu lain tidak bisa dibuka dari sini.
class GantiPasswordScreen extends StatefulWidget {
  const GantiPasswordScreen({super.key});

  @override
  State<GantiPasswordScreen> createState() => _GantiPasswordScreenState();
}

class _GantiPasswordScreenState extends State<GantiPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  final _currentCtrl = TextEditingController();
  final _newCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  bool _obsCurrent = true;
  bool _obsNew = true;
  bool _obsConfirm = true;
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _currentCtrl.dispose();
    _newCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    FocusScope.of(context).unfocus();
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await context.read<AuthProvider>().changePassword(
            currentPassword: _currentCtrl.text,
            newPassword: _newCtrl.text,
          );
      // Router redirect otomatis ke /dashboard karena mustChangePassword = false.
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Password berhasil diganti.')),
      );
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = _parseError(e);
        _loading = false;
      });
    }
  }

  String _parseError(Object e) {
    final info = ApiErrorInfo.from(e);
    if (info.kind == ApiErrorKind.network) {
      return 'Tidak dapat terhubung ke server. Periksa koneksi Anda.';
    }
    switch (info.code) {
      case 'INVALID_CREDENTIALS':
        return 'Password sementara salah.';
      case 'PASSWORD_SAME_AS_OLD':
        return 'Password baru tidak boleh sama dengan password sementara.';
      case 'VALIDATION_ERROR':
        final msg = _backendMessage(e);
        return msg ?? 'Password baru tidak memenuhi syarat.';
    }
    return 'Gagal mengganti password. Coba lagi.';
  }

  /// Pesan validasi pertama dari backend (error.details[0].message), jika ada.
  String? _backendMessage(Object e) {
    if (e is! DioException) return null;
    final data = e.response?.data;
    if (data is! Map || data['error'] is! Map) return null;
    final details = (data['error'] as Map)['details'];
    if (details is List && details.isNotEmpty && details.first is Map) {
      final m = (details.first as Map)['message'];
      if (m is String) return m;
    }
    return null;
  }

  Future<void> _logout() async {
    await context.read<AuthProvider>().logout();
    if (mounted) context.go('/login');
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;

    return PopScope(
      canPop: false,
      child: Scaffold(
        resizeToAvoidBottomInset: true,
        backgroundColor: AppTheme.darkBg,
        body: SafeArea(
          bottom: false,
          child: Column(
            children: [
              Expanded(
                child: Center(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 28),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                          width: 56,
                          height: 56,
                          decoration: BoxDecoration(
                            color: AppTheme.statusMenungguBg,
                            borderRadius: BorderRadius.circular(16),
                          ),
                          child: const Icon(Icons.lock_reset_rounded,
                              size: 28, color: AppTheme.statusMenungguText),
                        ),
                        const SizedBox(height: 16),
                        Text(
                          'Buat Password Baru',
                          style: GoogleFonts.plusJakartaSans(
                            color: Colors.white,
                            fontSize: 21,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          'Akun ${user?.nama ?? ''} masih memakai password '
                          'sementara dari Admin. Ganti password untuk '
                          'melanjutkan.',
                          textAlign: TextAlign.center,
                          style: GoogleFonts.plusJakartaSans(
                            color: Colors.white.withValues(alpha: 0.7),
                            fontSize: 13,
                            height: 1.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              _buildSheet(),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildSheet() {
    return Container(
      width: double.infinity,
      decoration: const BoxDecoration(
        color: AppTheme.cardBg,
        borderRadius: BorderRadius.vertical(top: Radius.circular(26)),
      ),
      child: SingleChildScrollView(
        padding: EdgeInsets.fromLTRB(
          22,
          24,
          22,
          16 + MediaQuery.of(context).padding.bottom,
        ),
        child: Form(
          key: _formKey,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (_error != null) ...[
                Container(
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(
                    color: const Color(0xFFFEF2F2),
                    borderRadius: BorderRadius.circular(9),
                    border: Border.all(color: const Color(0xFFFECACA)),
                  ),
                  child: Text(
                    _error!,
                    style: GoogleFonts.plusJakartaSans(
                        color: AppTheme.error, fontSize: 13),
                  ),
                ),
                const SizedBox(height: 14),
              ],
              _PwField(
                ctrl: _currentCtrl,
                label: 'Password Sementara',
                obscure: _obsCurrent,
                onToggle: () => setState(() => _obsCurrent = !_obsCurrent),
                validator: (v) => (v == null || v.isEmpty)
                    ? 'Password sementara wajib diisi'
                    : null,
              ),
              const SizedBox(height: 12),
              _PwField(
                ctrl: _newCtrl,
                label: 'Password Baru',
                obscure: _obsNew,
                onToggle: () => setState(() => _obsNew = !_obsNew),
                // Aturan sama dengan backend (changePasswordSchema).
                validator: (v) {
                  if (v == null || v.isEmpty) {
                    return 'Password baru wajib diisi';
                  }
                  if (v.length < 8) return 'Minimal 8 karakter';
                  if (v.length > 72) return 'Maksimal 72 karakter';
                  if (!v.contains(RegExp(r'[a-zA-Z]'))) {
                    return 'Harus mengandung huruf';
                  }
                  if (!v.contains(RegExp(r'[0-9]'))) {
                    return 'Harus mengandung angka';
                  }
                  if (v == _currentCtrl.text) {
                    return 'Tidak boleh sama dengan password sementara';
                  }
                  return null;
                },
              ),
              const SizedBox(height: 12),
              _PwField(
                ctrl: _confirmCtrl,
                label: 'Konfirmasi Password Baru',
                obscure: _obsConfirm,
                onToggle: () => setState(() => _obsConfirm = !_obsConfirm),
                validator: (v) => v != _newCtrl.text
                    ? 'Konfirmasi password tidak cocok'
                    : null,
              ),
              const SizedBox(height: 8),
              Text(
                'Minimal 8 karakter, berisi huruf dan angka.',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 12,
                  color: AppTheme.textSecondary,
                ),
              ),
              const SizedBox(height: 18),
              SizedBox(
                height: 50,
                child: ElevatedButton(
                  onPressed: _loading ? null : _submit,
                  child: _loading
                      ? const SizedBox(
                          width: 18,
                          height: 18,
                          child: CircularProgressIndicator(
                            strokeWidth: 2.5,
                            color: Colors.white,
                          ),
                        )
                      : const Text('Simpan & Lanjutkan'),
                ),
              ),
              const SizedBox(height: 6),
              TextButton.icon(
                onPressed: _loading ? null : _logout,
                icon: const Icon(Icons.logout_rounded, size: 16),
                label: const Text('Keluar'),
                style: TextButton.styleFrom(
                  foregroundColor: AppTheme.textSecondary,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PwField extends StatelessWidget {
  final TextEditingController ctrl;
  final String label;
  final bool obscure;
  final VoidCallback onToggle;
  final String? Function(String?) validator;

  const _PwField({
    required this.ctrl,
    required this.label,
    required this.obscure,
    required this.onToggle,
    required this.validator,
  });

  @override
  Widget build(BuildContext context) {
    return TextFormField(
      controller: ctrl,
      obscureText: obscure,
      decoration: InputDecoration(
        labelText: label,
        prefixIcon: const Icon(Icons.lock_outline_rounded, size: 18),
        suffixIcon: IconButton(
          icon: Icon(
            obscure ? Icons.visibility_outlined : Icons.visibility_off_outlined,
            size: 18,
          ),
          onPressed: onToggle,
        ),
      ),
      validator: validator,
    );
  }
}
