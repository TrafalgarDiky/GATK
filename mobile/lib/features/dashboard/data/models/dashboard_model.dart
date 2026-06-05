class DashboardSummary {
  final int availableCount;
  final int activeCount;
  final int completedTotal;
  final int completedLast7Days;
  final int windowDays;

  const DashboardSummary({
    required this.availableCount,
    required this.activeCount,
    required this.completedTotal,
    required this.completedLast7Days,
    required this.windowDays,
  });

  factory DashboardSummary.fromJson(Map<String, dynamic> json) {
    final summary = json['summary'] as Map<String, dynamic>;
    final window = json['window'] as Map<String, dynamic>? ?? {};
    return DashboardSummary(
      availableCount: summary['availableCount'] as int? ?? 0,
      activeCount: summary['activeCount'] as int? ?? 0,
      completedTotal: summary['completedTotal'] as int? ?? 0,
      completedLast7Days: summary['completedLast7Days'] as int? ?? 0,
      windowDays: window['days'] as int? ?? 7,
    );
  }
}
