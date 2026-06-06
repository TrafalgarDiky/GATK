import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../../auth/presentation/providers/auth_provider.dart';
import '../../../auth/data/auth_repository.dart';
import '../../../tugas/presentation/providers/tugas_provider.dart';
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

    final tugas = context.watch<TugasProvider>();
    final selesaiCount = tugas.riwayat.length;
    final aktifCount = tugas.myTugas.length;

    return Scaffold(
      backgroundColor: AppTheme.surface,
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        leading: GestureDetector(
          onTap: () => context.pop(),
          child: Container(
            margin: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: Colors.white.withValues(alpha: 0.2),
              borderRadius: BorderRadius.circular(11),
              border: Border.all(
                  color: Colors.white.withValues(alpha: 0.3)),
            ),
            child: const Icon(Icons.arrow_back_ios_new_rounded,
                size: 18, color: Colors.white),
          ),
        ),
        title: Text(
          'Profil',
          style: GoogleFonts.plusJakartaSans(
            color: Colors.white,
            fontSize: 16,
            fontWeight: FontWeight.w700,
          ),
        ),
      ),
      extendBodyBehindAppBar: true,
      body: SingleChildScrollView(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Gradient hero
            Container(
              padding: const EdgeInsets.fromLTRB(22, 0, 22, 24),
              decoration: const BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    Color(0xFF14306E),
                    Color(0xFF1D4FD7),
                    Color(0xFF3F74F0),
                  ],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius:
                    BorderRadius.vertical(bottom: Radius.circular(28)),
              ),
              child: SafeArea(
                bottom: false,
                child: Row(
                  children: [
                    // Avatar
                    Container(
                      width: 62,
                      height: 62,
                      decoration: BoxDecoration(
                        color: Colors.white.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(17),
                        border: Border.all(
                          color: Colors.white.withValues(alpha: 0.25),
                          width: 1,
                        ),
                      ),
                      child: Center(
                        child: Text(
                          _initials(user.nama),
                          style: GoogleFonts.plusJakartaSans(
                            color: Colors.white,
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 15),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            user.nama,
                            style: GoogleFonts.plusJakartaSans(
                              color: Colors.white,
                              fontSize: 18,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.2,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 3),
                          Text(
                            user.email,
                            style: GoogleFonts.jetBrainsMono(
                              color: Colors.white.withValues(alpha: 0.8),
                              fontSize: 12.5,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                          const SizedBox(height: 9),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 10, vertical: 4),
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.18),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.shield_outlined,
                                    size: 12, color: Colors.white),
                                const SizedBox(width: 6),
                                Text(
                                  'Petugas Gudang',
                                  style: GoogleFonts.plusJakartaSans(
                                    fontSize: 11.5,
                                    fontWeight: FontWeight.w700,
                                    color: Colors.white,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 16),
            // Stat tiles
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Row(
                children: [
                  Expanded(
                    child: _StatTile(
                      tint: AppTheme.statusSelesaiBg,
                      icon: Icons.check_circle_rounded,
                      iconColor: AppTheme.statusSelesaiText,
                      value: selesaiCount.toString(),
                      label: 'Selesai',
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _StatTile(
                      tint: AppTheme.statusDiambilBg,
                      icon: Icons.layers_rounded,
                      iconColor: AppTheme.statusDiambilText,
                      value: aktifCount.toString(),
                      label: 'Aktif',
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: _StatTile(
                      tint: AppTheme.statusMenungguBg,
                      icon: Icons.access_time_rounded,
                      iconColor: AppTheme.statusMenungguText,
                      value: user.statusAkun == 'AKTIF' ? 'Aktif' : 'Nonaktif',
                      label: 'Status',
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            // Account section
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Text(
                'Akun',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 14.5,
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                ),
              ),
            ),
            const SizedBox(height: 10),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: _MenuCard(
                items: [
                  _MenuItem(
                    icon: Icons.person_outline_rounded,
                    iconTint: AppTheme.accentSoft,
                    iconColor: AppTheme.primary,
                    title: 'Informasi Akun',
                    subtitle: user.divisi?.isNotEmpty == true
                        ? user.divisi!
                        : user.role,
                    onTap: null,
                  ),
                  _MenuItem(
                    icon: Icons.lock_outline_rounded,
                    iconTint: AppTheme.surface2,
                    iconColor: AppTheme.textInk2,
                    title: 'Ganti Password',
                    subtitle: 'Keamanan akun',
                    onTap: () => setState(
                        () => _showChangePassword = !_showChangePassword),
                  ),
                  _MenuItem(
                    icon: Icons.notifications_outlined,
                    iconTint: AppTheme.statusMenungguBg,
                    iconColor: AppTheme.statusMenungguText,
                    title: 'Notifikasi',
                    subtitle: 'Tugas baru & pengingat',
                    onTap: null,
                  ),
                ],
              ),
            ),
            if (_showChangePassword) ...[
              const SizedBox(height: 12),
              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 16),
                child: _ChangePasswordCard(
                  onClose: () =>
                      setState(() => _showChangePassword = false),
                ),
              ),
            ],
            const SizedBox(height: 16),
            // Info section
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: Text(
                'Informasi',
                style: GoogleFonts.plusJakartaSans(
                  fontSize: 14.5,
                  fontWeight: FontWeight.w700,
                  color: AppTheme.textPrimary,
                ),
              ),
            ),
            const SizedBox(height: 10),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: _MenuCard(
                items: [
                  _MenuItem(
                    icon: Icons.business_outlined,
                    iconTint: AppTheme.surface2,
                    iconColor: AppTheme.textInk2,
                    title: user.divisi?.isNotEmpty == true
                        ? user.divisi!
                        : 'Gudang ATK',
                    subtitle: 'Penempatan',
                    onTap: null,
                  ),
                  _MenuItem(
                    icon: Icons.info_outline_rounded,
                    iconTint: AppTheme.surface2,
                    iconColor: AppTheme.textInk2,
                    title: 'GATK Petugas v1.0.0',
                    subtitle: 'Sistem Informasi Gudang ATK',
                    onTap: null,
                  ),
                ],
              ),
            ),
            const SizedBox(height: 16),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 16),
              child: _MenuCard(
                items: [
                  _MenuItem(
                    icon: Icons.logout_rounded,
                    iconTint: const Color(0xFFFCE4DF),
                    iconColor: AppTheme.error,
                    title: 'Keluar',
                    subtitle: 'Logout dari akun ini',
                    titleColor: AppTheme.error,
                    onTap: () => _logout(auth),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 32),
          ],
        ),
      ),
    );
  }

  String _initials(String name) {
    final parts = name.trim().split(RegExp(r'\s+'));
    if (parts.length >= 2) return '${parts[0][0]}${parts[1][0]}'.toUpperCase();
    return name.isNotEmpty ? name[0].toUpperCase() : 'P';
  }

  Future<void> _logout(AuthProvider auth) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: Text('Keluar',
            style: GoogleFonts.plusJakartaSans(fontWeight: FontWeight.w700)),
        content: Text('Yakin ingin keluar dari aplikasi?',
            style: GoogleFonts.plusJakartaSans(color: AppTheme.textSecondary)),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx, false),
            child: const Text('Batal'),
          ),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppTheme.error),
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
  }
}

class _StatTile extends StatelessWidget {
  final Color tint;
  final IconData icon;
  final Color iconColor;
  final String value;
  final String label;

  const _StatTile({
    required this.tint,
    required this.icon,
    required this.iconColor,
    required this.value,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(13),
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
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            width: 32,
            height: 32,
            decoration: BoxDecoration(
              color: tint,
              borderRadius: BorderRadius.circular(9),
            ),
            child: Icon(icon, color: iconColor, size: 17),
          ),
          const SizedBox(height: 9),
          Text(
            value,
            style: GoogleFonts.jetBrainsMono(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: AppTheme.textPrimary,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            label,
            style: GoogleFonts.plusJakartaSans(
              fontSize: 11,
              fontWeight: FontWeight.w600,
              color: AppTheme.textSecondary,
            ),
          ),
        ],
      ),
    );
  }
}

class _MenuCard extends StatelessWidget {
  final List<_MenuItem> items;
  const _MenuCard({required this.items});

  @override
  Widget build(BuildContext context) {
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
          final isLast = i == items.length - 1;
          return GestureDetector(
            onTap: item.onTap,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 15, vertical: 14),
              decoration: BoxDecoration(
                color: item.onTap != null ? null : null,
                border: isLast
                    ? null
                    : const Border(
                        bottom: BorderSide(color: AppTheme.divider2)),
              ),
              child: Row(
                children: [
                  Container(
                    width: 36,
                    height: 36,
                    decoration: BoxDecoration(
                      color: item.iconTint,
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(item.icon, size: 18, color: item.iconColor),
                  ),
                  const SizedBox(width: 13),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          item.title,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 14,
                            fontWeight: FontWeight.w600,
                            color: item.titleColor ?? AppTheme.textPrimary,
                          ),
                        ),
                        Text(
                          item.subtitle,
                          style: GoogleFonts.plusJakartaSans(
                            fontSize: 11.5,
                            color: AppTheme.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (item.onTap != null)
                    const Icon(Icons.chevron_right_rounded,
                        size: 18, color: AppTheme.textFaint),
                ],
              ),
            ),
          );
        }).toList(),
      ),
    );
  }
}

class _MenuItem {
  final IconData icon;
  final Color iconTint;
  final Color iconColor;
  final String title;
  final String subtitle;
  final Color? titleColor;
  final VoidCallback? onTap;

  const _MenuItem({
    required this.icon,
    required this.iconTint,
    required this.iconColor,
    required this.title,
    required this.subtitle,
    this.titleColor,
    this.onTap,
  });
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
      return 'Password baru tidak boleh sama dengan lama.';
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
                Expanded(
                  child: Text(
                    'Ganti Password',
                    style: GoogleFonts.plusJakartaSans(
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      color: AppTheme.textPrimary,
                    ),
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
                    style: GoogleFonts.plusJakartaSans(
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
                  border: Border.all(color: const Color(0xFF6EE7B7)),
                ),
                child: Text(_success!,
                    style: GoogleFonts.plusJakartaSans(
                        color: AppTheme.statusSelesaiText, fontSize: 13)),
              ),
              const SizedBox(height: 12),
            ],
            _PwField(
              ctrl: _currentCtrl,
              label: 'Password Saat Ini',
              obscure: _obsCurrentPw,
              onToggle: () => setState(() => _obsCurrentPw = !_obsCurrentPw),
              validator: (v) =>
                  v!.isEmpty ? 'Password saat ini wajib diisi' : null,
            ),
            const SizedBox(height: 12),
            _PwField(
              ctrl: _newCtrl,
              label: 'Password Baru',
              obscure: _obsNewPw,
              onToggle: () => setState(() => _obsNewPw = !_obsNewPw),
              validator: (v) {
                if (v == null || v.isEmpty) return 'Password baru wajib diisi';
                if (v.length < 8) return 'Minimal 8 karakter';
                if (!v.contains(RegExp(r'[0-9]'))) return 'Harus mengandung angka';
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
              onToggle: () => setState(() => _obsConfirmPw = !_obsConfirmPw),
              validator: (v) => v != _newCtrl.text
                  ? 'Konfirmasi password tidak cocok'
                  : null,
            ),
            const SizedBox(height: 16),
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
