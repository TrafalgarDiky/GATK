import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../auth/data/auth_repository.dart';
import '../../../../core/theme/app_theme.dart';

class ProfilScreen extends StatefulWidget {
  const ProfilScreen({super.key});

  @override
  State<ProfilScreen> createState() => _ProfilScreenState();
}

class _ProfilScreenState extends State<ProfilScreen> {
  bool _showChangePassword = false;

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final user = auth.user;

    if (user == null) return const SizedBox.shrink();

    return Scaffold(
      appBar: AppBar(title: const Text('Profil')),
      body: SingleChildScrollView(
        padding: const EdgeInsets.all(20),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            _buildProfileCard(user),
            const SizedBox(height: 16),
            if (_showChangePassword)
              _ChangePasswordCard(
                onClose: () =>
                    setState(() => _showChangePassword = false),
              )
            else
              OutlinedButton.icon(
                icon: const Icon(Icons.lock_outline_rounded, size: 18),
                label: const Text('Ganti Password'),
                onPressed: () =>
                    setState(() => _showChangePassword = true),
              ),
            const SizedBox(height: 16),
            _buildLogoutButton(auth),
          ],
        ),
      ),
    );
  }

  Widget _buildProfileCard(user) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.cardBg,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.divider),
      ),
      child: Column(
        children: [
          Container(
            width: 64,
            height: 64,
            decoration: BoxDecoration(
              color: AppTheme.primary.withOpacity(0.1),
              shape: BoxShape.circle,
            ),
            child: const Icon(Icons.person_rounded,
                color: AppTheme.primary, size: 32),
          ),
          const SizedBox(height: 14),
          Text(
            user.nama,
            style: Theme.of(context).textTheme.titleLarge,
            textAlign: TextAlign.center,
          ),
          const SizedBox(height: 4),
          Text(
            user.email,
            style: Theme.of(context).textTheme.bodySmall,
          ),
          const SizedBox(height: 16),
          const Divider(),
          const SizedBox(height: 12),
          _ProfileRow(
              icon: Icons.badge_outlined,
              label: 'Role',
              value: user.role),
          if (user.divisi != null && user.divisi!.isNotEmpty)
            _ProfileRow(
                icon: Icons.business_outlined,
                label: 'Divisi',
                value: user.divisi!),
          _ProfileRow(
            icon: Icons.verified_outlined,
            label: 'Status Akun',
            value: user.statusAkun,
            valueColor: user.statusAkun == 'AKTIF'
                ? AppTheme.statusSelesaiText
                : AppTheme.error,
          ),
        ],
      ),
    );
  }

  Widget _buildLogoutButton(AuthProvider auth) {
    return OutlinedButton.icon(
      icon: const Icon(Icons.logout_rounded, size: 18),
      label: const Text('Keluar'),
      style: OutlinedButton.styleFrom(
        foregroundColor: AppTheme.error,
        side: const BorderSide(color: AppTheme.error),
      ),
      onPressed: () async {
        final confirm = await showDialog<bool>(
          context: context,
          builder: (ctx) => AlertDialog(
            title: const Text('Keluar'),
            content: const Text('Yakin ingin keluar dari aplikasi?'),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: const Text('Batal'),
              ),
              ElevatedButton(
                style: ElevatedButton.styleFrom(
                    backgroundColor: AppTheme.error),
                onPressed: () => Navigator.pop(ctx, true),
                child: const Text('Keluar'),
              ),
            ],
          ),
        );
        if (confirm == true && mounted) {
          await auth.logout();
          if (mounted) context.go('/login');
        }
      },
    );
  }
}

class _ProfileRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final Color? valueColor;

  const _ProfileRow({
    required this.icon,
    required this.label,
    required this.value,
    this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 10),
      child: Row(
        children: [
          Icon(icon, size: 16, color: AppTheme.textSecondary),
          const SizedBox(width: 10),
          SizedBox(
            width: 80,
            child: Text(label,
                style: Theme.of(context).textTheme.bodySmall),
          ),
          Expanded(
            child: Text(
              value,
              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                    fontWeight: FontWeight.w500,
                    color: valueColor,
                  ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ChangePasswordCard extends StatefulWidget {
  final VoidCallback onClose;

  const _ChangePasswordCard({required this.onClose});

  @override
  State<_ChangePasswordCard> createState() => _ChangePasswordCardState();
}

class _ChangePasswordCardState extends State<_ChangePasswordCard> {
  final _formKey = GlobalKey<FormState>();
  final _currentCtrl = TextEditingController();
  final _newCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  bool _obsCurrentPw = true;
  bool _obsNewPw = true;
  bool _obsConfirmPw = true;
  bool _loading = false;
  String? _error;
  String? _success;

  @override
  void dispose() {
    _currentCtrl.dispose();
    _newCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _loading = true;
      _error = null;
      _success = null;
    });

    try {
      final repo = context.read<AuthRepository>();
      await repo.changePassword(
        currentPassword: _currentCtrl.text,
        newPassword: _newCtrl.text,
      );

      if (mounted) {
        setState(() {
          _success = 'Password berhasil diubah.';
          _loading = false;
        });
        _currentCtrl.clear();
        _newCtrl.clear();
        _confirmCtrl.clear();
      }
    } catch (e) {
      if (mounted) {
        setState(() {
          _error = _parseError(e);
          _loading = false;
        });
      }
    }
  }

  String _parseError(dynamic e) {
    final str = e.toString();
    if (str.contains('INVALID_CREDENTIALS') || str.contains('401')) {
      return 'Password saat ini salah.';
    }
    if (str.contains('PASSWORD_SAME_AS_OLD') || str.contains('422')) {
      return 'Password baru tidak boleh sama dengan password lama.';
    }
    return 'Gagal mengubah password. Coba lagi.';
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: AppTheme.cardBg,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: AppTheme.divider),
      ),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                const Expanded(
                  child: Text(
                    'Ganti Password',
                    style: TextStyle(
                        fontSize: 15,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.textPrimary),
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.close_rounded, size: 20),
                  onPressed: widget.onClose,
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                ),
              ],
            ),
            const SizedBox(height: 16),
            if (_error != null) ...[
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFFEF2F2),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(color: const Color(0xFFFECACA)),
                ),
                child: Text(_error!,
                    style: const TextStyle(
                        color: AppTheme.error, fontSize: 13)),
              ),
              const SizedBox(height: 12),
            ],
            if (_success != null) ...[
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.statusSelesaiBg,
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                      color: AppTheme.statusSelesaiText
                          .withOpacity(0.3)),
                ),
                child: Text(_success!,
                    style: const TextStyle(
                        color: AppTheme.statusSelesaiText,
                        fontSize: 13)),
              ),
              const SizedBox(height: 12),
            ],
            _PwField(
              ctrl: _currentCtrl,
              label: 'Password Saat Ini',
              obscure: _obsCurrentPw,
              onToggle: () =>
                  setState(() => _obsCurrentPw = !_obsCurrentPw),
              validator: (v) =>
                  v!.isEmpty ? 'Password saat ini wajib diisi' : null,
            ),
            const SizedBox(height: 12),
            _PwField(
              ctrl: _newCtrl,
              label: 'Password Baru',
              obscure: _obsNewPw,
              onToggle: () =>
                  setState(() => _obsNewPw = !_obsNewPw),
              validator: (v) {
                if (v == null || v.isEmpty) {
                  return 'Password baru wajib diisi';
                }
                if (v.length < 8) {
                  return 'Minimal 8 karakter';
                }
                if (!v.contains(RegExp(r'[0-9]'))) {
                  return 'Harus mengandung angka';
                }
                if (!v.contains(RegExp(r'[A-Z]'))) {
                  return 'Harus mengandung huruf kapital';
                }
                return null;
              },
            ),
            const SizedBox(height: 12),
            _PwField(
              ctrl: _confirmCtrl,
              label: 'Konfirmasi Password Baru',
              obscure: _obsConfirmPw,
              onToggle: () =>
                  setState(() => _obsConfirmPw = !_obsConfirmPw),
              validator: (v) => v != _newCtrl.text
                  ? 'Konfirmasi password tidak cocok'
                  : null,
            ),
            const SizedBox(height: 16),
            SizedBox(
              height: 46,
              child: ElevatedButton(
                onPressed: _loading ? null : _submit,
                child: _loading
                    ? const SizedBox(
                        width: 18,
                        height: 18,
                        child: CircularProgressIndicator(
                            strokeWidth: 2.5,
                            color: Colors.white),
                      )
                    : const Text('Simpan Password'),
              ),
            ),
          ],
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
            obscure
                ? Icons.visibility_outlined
                : Icons.visibility_off_outlined,
            size: 18,
          ),
          onPressed: onToggle,
        ),
      ),
      validator: validator,
    );
  }
}
