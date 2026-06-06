import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with SingleTickerProviderStateMixin {
  late AnimationController _ctrl;
  late Animation<double> _logoScale;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 550),
    );
    _logoScale = CurvedAnimation(
      parent: _ctrl,
      curve: const Cubic(0.2, 0.85, 0.25, 1.0),
    );
    _ctrl.forward();

    Future.delayed(const Duration(milliseconds: 2300), () {
      if (mounted) context.go('/login');
    });
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => context.go('/login'),
      child: Scaffold(
        backgroundColor: const Color(0xFF0E1421),
        body: Stack(
          children: [
            // Radial glow background
            Positioned.fill(
              child: CustomPaint(painter: _GlowPainter()),
            ),
            // Center content
            Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Logo square with glow
                  ScaleTransition(
                    scale: _logoScale,
                    child: Container(
                      width: 94,
                      height: 94,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF2563EB), Color(0xFF4F7DF3)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.circular(27),
                        boxShadow: [
                          BoxShadow(
                            color: const Color(0xFF2563EB).withValues(alpha: 0.55),
                            blurRadius: 55,
                            offset: const Offset(0, 22),
                          ),
                        ],
                      ),
                      child: Center(
                        child: Text(
                          'G',
                          style: GoogleFonts.plusJakartaSans(
                            color: Colors.white,
                            fontSize: 46,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 24),
                  Text(
                    'GATK Petugas',
                    style: GoogleFonts.plusJakartaSans(
                      color: Colors.white,
                      fontSize: 28,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.5,
                    ),
                  ),
                  const SizedBox(height: 9),
                  Text(
                    'Sistem Informasi Gudang ATK',
                    style: GoogleFonts.plusJakartaSans(
                      color: Colors.white.withValues(alpha: 0.62),
                      fontSize: 13,
                      letterSpacing: 0.1,
                    ),
                  ),
                ],
              ),
            ),
            // Bottom: spinner + version
            Positioned(
              bottom: 40,
              left: 0,
              right: 0,
              child: Column(
                children: [
                  SizedBox(
                    width: 26,
                    height: 26,
                    child: CircularProgressIndicator(
                      strokeWidth: 3,
                      color: const Color(0xFF7AA2FF),
                      backgroundColor: Colors.white.withValues(alpha: 0.16),
                    ),
                  ),
                  const SizedBox(height: 18),
                  Text(
                    'v1.0.0',
                    style: GoogleFonts.jetBrainsMono(
                      color: Colors.white.withValues(alpha: 0.46),
                      fontSize: 11,
                      letterSpacing: 0.4,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _GlowPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint();

    // Top center glow
    paint.shader = RadialGradient(
      colors: [
        const Color(0xFF2563EB).withValues(alpha: 0.32),
        Colors.transparent,
      ],
      stops: const [0, 1],
    ).createShader(Rect.fromCircle(
      center: Offset(size.width / 2, size.height * 0.36),
      radius: 280,
    ));
    canvas.drawRect(Offset.zero & size, paint);

    // Bottom right glow
    paint.shader = RadialGradient(
      colors: [
        const Color(0xFF4F7DF3).withValues(alpha: 0.16),
        Colors.transparent,
      ],
      stops: const [0, 1],
    ).createShader(Rect.fromCircle(
      center: Offset(size.width * 0.84, size.height * 0.92),
      radius: 210,
    ));
    canvas.drawRect(Offset.zero & size, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
