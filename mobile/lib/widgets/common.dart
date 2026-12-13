import 'package:cached_network_image/cached_network_image.dart';
import 'package:material_ui/material_ui.dart';
import '../core/format.dart';
import '../core/theme.dart';
import 'package:provider/provider.dart';
import '../providers/app_provider.dart';

class NetImg extends StatelessWidget {
  final String? url;
  final BoxFit fit;
  final double? width, height;
  const NetImg(this.url, {super.key, this.fit = BoxFit.cover, this.width, this.height});

  @override
  Widget build(BuildContext context) {
    final u = img(url);
    final ph = Container(width: width, height: height, color: const Color(0xFFE2E8F0), child: const Icon(Icons.image_outlined, color: Color(0xFF94A3B8)));
    if (u.isEmpty) return ph;
    return CachedNetworkImage(imageUrl: u, fit: fit, width: width, height: height, placeholder: (_, _) => ph, errorWidget: (_, _, _) => ph);
  }
}

class Avatar extends StatelessWidget {
  final Map? user;
  final double size;
  const Avatar(this.user, {super.key, this.size = 40});

  @override
  Widget build(BuildContext context) {
    final a = user?['avatar']?.toString();
    if (a != null && a.isNotEmpty) {
      return ClipOval(child: NetImg(a, width: size, height: size));
    }
    final name = (user?['name'] ?? '?').toString().trim();
    final initials = name.split(RegExp(r'\s+')).where((s) => s.isNotEmpty).take(2).map((s) => s[0]).join().toUpperCase();
    return CircleAvatar(
      radius: size / 2,
      backgroundColor: AppColors.brand,
      child: Text(initials.isEmpty ? '?' : initials, style: TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: size * 0.36)),
    );
  }
}

class EmptyView extends StatelessWidget {
  final IconData icon;
  final String title;
  final String? text;
  final Widget? action;
  const EmptyView({super.key, required this.icon, required this.title, this.text, this.action});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          CircleAvatar(radius: 42, backgroundColor: AppColors.brand.withValues(alpha: 0.08), child: Icon(icon, size: 38, color: AppColors.brand)),
          const SizedBox(height: 16),
          Text(title, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
          if (text != null) ...[
            const SizedBox(height: 6),
            Text(text!, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.muted)),
          ],
          if (action != null) ...[const SizedBox(height: 20), action!],
        ]),
      ),
    );
  }
}

class Logo extends StatelessWidget {
  final double size;
  final bool light;
  const Logo({super.key, this.size = 24, this.light = false});
  @override
  Widget build(BuildContext context) {
    final custom = (context.watch<AppProvider>().settings['branding'] as Map?)?['logo']?.toString() ?? '';
    if (custom.isNotEmpty && !light) return SizedBox(height: size * 1.5, child: NetImg(custom, fit: BoxFit.contain));
    return _default();
  }

  // Same BuySellAdda logo artwork as the website
  Widget _default() {
    final img = Image.asset('assets/brand/logo_full.png', height: size * 1.9, fit: BoxFit.contain);
    if (!light) return img;
    return Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(10)), child: img);
  }
}

/// Full logo with tagline (login, splash, account)
class FullLogo extends StatelessWidget {
  final double height;
  const FullLogo({super.key, this.height = 110});
  @override
  Widget build(BuildContext context) => Image.asset('assets/brand/logo_full.png', height: height);
}

const _icons = <String, IconData>{
  'car': Icons.directions_car_outlined,
  'home': Icons.home_outlined,
  'smartphone': Icons.smartphone_outlined,
  'briefcase': Icons.work_outline,
  'bike': Icons.two_wheeler_outlined,
  'tv': Icons.tv_outlined,
  'truck': Icons.local_shipping_outlined,
  'sofa': Icons.chair_outlined,
  'shirt': Icons.checkroom_outlined,
  'book': Icons.menu_book_outlined,
  'dog': Icons.pets_outlined,
  'wrench': Icons.build_outlined,
};
IconData categoryIcon(String? key) => _icons[key] ?? Icons.grid_view_outlined;

void toast(BuildContext context, String msg, {bool error = false}) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(
      content: Text(msg),
      behavior: SnackBarBehavior.floating,
      backgroundColor: error ? const Color(0xFFDC2626) : const Color(0xFF0F172A),
    ));
}

const kStatusColors = <String, Color>{
  'active': Color(0xFF16A34A),
  'pending': Color(0xFFD97706),
  'rejected': Color(0xFFDC2626),
  'sold': Color(0xFF475569),
  'inactive': Color(0xFF94A3B8),
  'expired': Color(0xFFEA580C),
};

/// 3D category icon uploaded from admin (falls back to the line icon)
class CategoryIconImage extends StatelessWidget {
  final Map c;
  const CategoryIconImage(this.c, {super.key});
  @override
  Widget build(BuildContext context) {
    final url = (c['iconImage'] ?? '').toString();
    final fallback = FittedBox(child: Icon(categoryIcon(c['icon']), color: AppColors.brand));
    if (url.isEmpty) return fallback;
    return CachedNetworkImage(imageUrl: img(url), fit: BoxFit.contain, errorWidget: (_, _, _) => fallback);
  }
}
