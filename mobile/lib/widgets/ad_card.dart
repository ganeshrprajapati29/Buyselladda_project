import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../screens/ad_detail_screen.dart';
import '../screens/login_screen.dart';
import 'common.dart';

class AdCard extends StatelessWidget {
  final Map ad;
  final VoidCallback? onUnfavorite;
  const AdCard({super.key, required this.ad, this.onUnfavorite});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final id = ad['_id'].toString();
    final fav = auth.isFavorite(id);
    final featured = ad['isFeatured'] == true;
    final images = ad['images'] as List? ?? [];
    final loc = ad['location'] as Map? ?? {};

    return GestureDetector(
      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => AdDetailScreen(id: id))),
      child: Container(
        decoration: BoxDecoration(
          color: Colors.white,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: featured ? AppColors.accent : AppColors.border, width: featured ? 1.4 : 1),
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          AspectRatio(
            aspectRatio: 4 / 3,
            child: Stack(fit: StackFit.expand, children: [
              NetImg(images.isNotEmpty ? images.first.toString() : null),
              if (featured)
                Positioned(
                  left: 8,
                  top: 8,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                    decoration: BoxDecoration(color: AppColors.accent, borderRadius: BorderRadius.circular(4)),
                    child: const Text('FEATURED', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
                  ),
                ),
              if (ad['isUrgent'] == true)
                Positioned(
                  left: 8,
                  top: featured ? 30 : 8,
                  child: Container(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2), decoration: BoxDecoration(color: const Color(0xFFDC2626), borderRadius: BorderRadius.circular(4)), child: const Text('URGENT', style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800))),
                ),
              if (images.length > 1)
                Positioned(
                  left: 8,
                  bottom: 8,
                  child: Container(padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2), decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(4)), child: Row(children: [const Icon(Icons.photo_camera, size: 11, color: Colors.white), const SizedBox(width: 3), Text('${images.length}', style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w700))])),
                ),
              if (ad['status'] == 'sold')
                Container(color: Colors.black45, alignment: Alignment.center, child: const Text('SOLD', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 18))),
              Positioned(
                right: 6,
                top: 6,
                child: Material(
                  color: Colors.white,
                  shape: const CircleBorder(),
                  elevation: 2,
                  child: InkWell(
                    customBorder: const CircleBorder(),
                    onTap: () async {
                      if (!auth.loggedIn) return LoginScreen.open(context);
                      try {
                        final now = await auth.toggleFavorite(id);
                        if (!now) onUnfavorite?.call();
                      } catch (e) {
                        if (context.mounted) toast(context, e.toString(), error: true);
                      }
                    },
                    child: Padding(
                      padding: const EdgeInsets.all(6),
                      child: Icon(fav ? Icons.favorite : Icons.favorite_border, size: 20, color: fav ? Colors.red : Colors.black87),
                    ),
                  ),
                ),
              ),
            ]),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(10, 8, 10, 8),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(price(ad['price'] as num?), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
                const SizedBox(height: 2),
                Text(ad['title']?.toString() ?? '', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 13, color: Color(0xFF475569))),
                const Spacer(),
                Row(children: [
                  Expanded(child: Text((loc['city'] ?? '').toString().toUpperCase(), maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10, color: AppColors.muted))),
                  Text(timeAgo(ad['createdAt']?.toString()).toUpperCase(), style: const TextStyle(fontSize: 10, color: AppColors.muted)),
                ]),
              ]),
            ),
          ),
        ]),
      ),
    );
  }
}

/// Grid delegate used everywhere ads are shown in two columns
const adGridDelegate = SliverGridDelegateWithFixedCrossAxisCount(
  crossAxisCount: 2,
  mainAxisSpacing: 10,
  crossAxisSpacing: 10,
  childAspectRatio: 0.66,
);
