import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import '../../core/utils/formatters.dart';

class StatusBadge extends StatelessWidget {
  final String status;
  final bool large;

  const StatusBadge({super.key, required this.status, this.large = false});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.symmetric(
        horizontal: large ? 12 : 8,
        vertical: large ? 6 : 4,
      ),
      decoration: BoxDecoration(
        color: statusTugasBgColor(status),
        borderRadius: BorderRadius.circular(large ? 9 : 7),
      ),
      child: Text(
        statusTugasLabel(status),
        style: GoogleFonts.plusJakartaSans(
          color: statusTugasTextColor(status),
          fontSize: large ? 13 : 11,
          fontWeight: FontWeight.w700,
          letterSpacing: 0.1,
        ),
      ),
    );
  }
}
