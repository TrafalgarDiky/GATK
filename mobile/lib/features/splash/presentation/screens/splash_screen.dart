import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:google_fonts/google_fonts.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen>
    with TickerProviderStateMixin {
  // Entrance: logo pop + text rise (1.1s)
  late final AnimationController _entrance;
  // Concentric rings: infinite 2.8s loop
  late final AnimationController _rings;
  // Horizontal progress bar fill: 2.1s
  late final AnimationController _progress;

  late final Animation<double> _logoScale;
  late final Animation<double> _titleFade;
  late final Animation<Offset> _titleSlide;
  late final Animation<double> _tagFade;
  late final Animation<Offset> _tagSlide;
  late final Animation<double> _footFade;
  late final Animation<Offset> _footSlide;
  late final Animation<double> _barWidth;

  @override
  void initState() {
    super.initState();

    // ── Entrance controller ──────────────────────────────
    _entrance = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );

    _logoScale = Tween<double>(begin: 0.7, end: 1.0).animate(
      CurvedAnimation(
        parent: _entrance,
        curve: const Interval(0.0, 0.55, curve: Cubic(0.2, 0.85, 0.25, 1.0)),
      ),
    );

    _titleFade = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _entrance,
        curve: const Interval(0.23, 0.73, curve: Curves.easeOut),
      ),
    );
    _titleSlide = Tween<Offset>(
      begin: const Offset(0, 0.45),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _entrance,
      curve: const Interval(0.23, 0.73, curve: Cubic(0.2, 0.7, 0.3, 1.0)),
    ));

    _tagFade = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _entrance,
        curve: const Interval(0.36, 0.86, curve: Curves.easeOut),
      ),
    );
    _tagSlide = Tween<Offset>(
      begin: const Offset(0, 0.45),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _entrance,
      curve: const Interval(0.36, 0.86, curve: Cubic(0.2, 0.7, 0.3, 1.0)),
    ));

    _footFade = Tween<double>(begin: 0, end: 1).animate(
      CurvedAnimation(
        parent: _entrance,
        curve: const Interval(0.5, 1.0, curve: Curves.easeOut),
      ),
    );
    _footSlide = Tween<Offset>(
      begin: const Offset(0, 0.45),
      end: Offset.zero,
    ).animate(CurvedAnimation(
      parent: _entrance,
      curve: const Interval(0.5, 1.0, curve: Cubic(0.2, 0.7, 0.3, 1.0)),
    ));

    // ── Rings controller (infinite) ──────────────────────
    _rings = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2800),
    )..repeat();

    // ── Progress bar controller ──────────────────────────
    _progress = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 2100),
    );
    // spFill: 0→0.88 (70%) then 0.88→1.0 (30%)
    _barWidth = TweenSequence<double>([
      TweenSequenceItem(
        tween: Tween(begin: 0.0, end: 0.88)
            .chain(CurveTween(curve: const Cubic(0.5, 0, 0.2, 1))),
        weight: 70,
      ),
      TweenSequenceItem(
        tween: Tween(begin: 0.88, end: 1.0)
            .chain(CurveTween(curve: Curves.easeOut)),
        weight: 30,
      ),
    ]).animate(_progress);

    // Start animations
    _entrance.forward();
    Future.delayed(const Duration(milliseconds: 350), () {
      if (mounted) _progress.forward();
    });

    // Navigate to login after 2.3s
    Future.delayed(const Duration(milliseconds: 2300), () {
      if (mounted) context.go('/login');
    });
  }

  @override
  void dispose() {
    _entrance.dispose();
    _rings.dispose();
    _progress.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => context.go('/login'),
      child: Scaffold(
        backgroundColor: const Color(0xFF0B1019),
        body: Stack(
          children: [
            // Background radial glows
            Positioned.fill(
              child: CustomPaint(painter: _BgPainter()),
            ),

            // Pulsing concentric rings (behind logo)
            Positioned.fill(
              child: AnimatedBuilder(
                animation: _rings,
                builder: (_, __) => CustomPaint(
                  painter: _RingsPainter(_rings.value),
                ),
              ),
            ),

            // Center: logo + title + subtitle
            Center(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  // Logo with pop animation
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
                      child: Stack(
                        children: [
                          // Inner top highlight (inset glow)
                          Positioned(
                            top: 0,
                            left: 0,
                            right: 0,
                            child: Container(
                              height: 2,
                              decoration: BoxDecoration(
                                borderRadius: const BorderRadius.vertical(
                                  top: Radius.circular(27),
                                ),
                                color: Colors.white.withValues(alpha: 0.28),
                              ),
                            ),
                          ),
                          Center(
                            child: Text(
                              'G',
                              style: GoogleFonts.plusJakartaSans(
                                color: Colors.white,
                                fontSize: 46,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),

                  const SizedBox(height: 24),

                  // Title with fade + slide
                  FadeTransition(
                    opacity: _titleFade,
                    child: SlideTransition(
                      position: _titleSlide,
                      child: Text(
                        'GATK Petugas',
                        style: GoogleFonts.plusJakartaSans(
                          color: Colors.white,
                          fontSize: 28,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.5,
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(height: 9),

                  // Subtitle with fade + slide
                  FadeTransition(
                    opacity: _tagFade,
                    child: SlideTransition(
                      position: _tagSlide,
                      child: Text(
                        'Sistem Informasi Gudang ATK',
                        style: GoogleFonts.plusJakartaSans(
                          color: Colors.white.withValues(alpha: 0.62),
                          fontSize: 13,
                          letterSpacing: 0.1,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),

            // Bottom footer: progress bar + version
            Positioned(
              bottom: 40,
              left: 0,
              right: 0,
              child: FadeTransition(
                opacity: _footFade,
                child: SlideTransition(
                  position: _footSlide,
                  child: Column(
                    children: [
                      // Horizontal progress bar (design: 150×4px)
                      AnimatedBuilder(
                        animation: _barWidth,
                        builder: (_, __) => Center(
                          child: Container(
                            width: 150,
                            height: 4,
                            decoration: BoxDecoration(
                              color: Colors.white.withValues(alpha: 0.14),
                              borderRadius: BorderRadius.circular(999),
                            ),
                            alignment: Alignment.centerLeft,
                            child: FractionallySizedBox(
                              widthFactor: _barWidth.value,
                              child: Container(
                                decoration: BoxDecoration(
                                  gradient: const LinearGradient(
                                    colors: [Color(0xFF4F7DF3), Color(0xFF7AA2FF)],
                                  ),
                                  borderRadius: BorderRadius.circular(999),
                                ),
                              ),
                            ),
                          ),
                        ),
                      ),

                      const SizedBox(height: 16),

                      Text(
                        'Aplikasi Petugas Gudang · v1.0',
                        style: GoogleFonts.jetBrainsMono(
                          color: Colors.white.withValues(alpha: 0.46),
                          fontSize: 11,
                          letterSpacing: 0.4,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ── Background radial gradients ──────────────────────────────────────
class _BgPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint();

    paint.shader = RadialGradient(
      colors: [
        const Color(0xFF2563EB).withValues(alpha: 0.32),
        Colors.transparent,
      ],
    ).createShader(Rect.fromCircle(
      center: Offset(size.width / 2, size.height * 0.36),
      radius: 280,
    ));
    canvas.drawRect(Offset.zero & size, paint);

    paint.shader = RadialGradient(
      colors: [
        const Color(0xFF4F7DF3).withValues(alpha: 0.16),
        Colors.transparent,
      ],
    ).createShader(Rect.fromCircle(
      center: Offset(size.width * 0.84, size.height * 0.92),
      radius: 210,
    ));
    canvas.drawRect(Offset.zero & size, paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

// ── Pulsing concentric rings ─────────────────────────────────────────
// CSS: 3 rings, each expands from scale(.6) to scale(2.4), opacity .55→0
// Duration 2.8s, delays: 0s, 0.9s, 1.8s
class _RingsPainter extends CustomPainter {
  final double value; // 0..1, repeating

  const _RingsPainter(this.value);

  @override
  void paint(Canvas canvas, Size size) {
    // Logo center is approximately at 38% from top
    final center = Offset(size.width / 2, size.height * 0.385);
    const baseRadius = 47.0; // half of 94px logo
    const minScale = 0.6;
    const maxScale = 2.4;

    // Phase offsets: 0 / (0.9/2.8) / (1.8/2.8)
    const phases = [0.0, 0.3214, 0.6429];

    final paint = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1.5;

    for (final phase in phases) {
      final t = (value + phase) % 1.0;

      final radius =
          baseRadius * (minScale + (maxScale - minScale) * t);

      // opacity: 0.55 at t=0, fades to 0 at t=0.8, stays 0 after
      final opacity = t < 0.8 ? 0.55 * (1.0 - t / 0.8) : 0.0;

      paint.color = const Color(0xFF7AA2FF).withValues(alpha: opacity);
      canvas.drawCircle(center, radius, paint);
    }
  }

  @override
  bool shouldRepaint(covariant _RingsPainter old) => old.value != value;
}
