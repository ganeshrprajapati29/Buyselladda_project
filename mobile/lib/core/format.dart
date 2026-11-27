import 'package:intl/intl.dart';
import 'config.dart';

final _inr = NumberFormat.decimalPattern('en_IN');

String price(num? n) => '₹ ${_inr.format(n ?? 0)}';

String img(String? u) {
  if (u == null || u.isEmpty) return '';
  return u.startsWith('http') ? u : '${Config.baseUrl}$u';
}

String timeAgo(String? iso) {
  if (iso == null) return '';
  final d = DateTime.tryParse(iso)?.toLocal();
  if (d == null) return '';
  final s = DateTime.now().difference(d);
  if (s.inMinutes < 1) return 'Just now';
  if (s.inHours < 1) return '${s.inMinutes} min ago';
  if (s.inDays < 1) return '${s.inHours} hours ago';
  if (s.inDays == 1) return 'Yesterday';
  if (s.inDays < 7) return '${s.inDays} days ago';
  return DateFormat('d MMM').format(d).toUpperCase();
}

String dateText(String? iso) {
  final d = iso == null ? null : DateTime.tryParse(iso)?.toLocal();
  return d == null ? '' : DateFormat('d MMM yyyy').format(d);
}

String clock(String? iso) {
  final d = iso == null ? null : DateTime.tryParse(iso)?.toLocal();
  return d == null ? '' : DateFormat('h:mm a').format(d);
}

String locText(Map? l) => [l?['locality'], l?['city'], l?['state']].where((e) => e != null && e.toString().isNotEmpty).join(', ');
