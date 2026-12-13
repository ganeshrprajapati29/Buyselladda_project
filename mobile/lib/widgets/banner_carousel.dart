import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../core/api.dart';
import '../core/links.dart';
import 'common.dart';

final Map<String, Future<List>> _cache = {};

/// Admin-controlled banners for a placement (home_hero, home_middle, listing_top, ad_detail ...)
class BannerCarousel extends StatefulWidget {
  final String placement;
  /// Aspect ratio of the wide (desktop) image; banners with a phone image use 2:1
  final double aspect;
  final EdgeInsets padding;
  const BannerCarousel({super.key, required this.placement, this.aspect = 4, this.padding = const EdgeInsets.fromLTRB(16, 12, 16, 0)});

  static void clearCache() => _cache.clear();

  @override
  State<BannerCarousel> createState() => _BannerCarouselState();
}

class _BannerCarouselState extends State<BannerCarousel> {
  List banners = [];
  int index = 0;
  final ctrl = PageController();
  Timer? timer;

  @override
  void initState() {
    super.initState();
    _cache[widget.placement] ??= api.get('/banners', {'placement': widget.placement, 'platform': 'app'}).then((d) => d['banners'] as List).catchError((_) => <dynamic>[]);
    _cache[widget.placement]!.then((b) {
      if (!mounted) return;
      setState(() => banners = b);
      if (b.length > 1) {
        timer = Timer.periodic(const Duration(seconds: 5), (_) {
          if (!ctrl.hasClients) return;
          ctrl.animateToPage((index + 1) % banners.length, duration: const Duration(milliseconds: 600), curve: Curves.easeOutCubic);
        });
      }
    });
  }

  @override
  void dispose() {
    timer?.cancel();
    ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (banners.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: widget.padding,
      child: AspectRatio(
        aspectRatio: banners.any((b) => (b['mobileImage'] ?? '').toString().isNotEmpty) ? 2 : widget.aspect,
        child: ClipRRect(
          borderRadius: BorderRadius.circular(16),
          child: Stack(children: [
            PageView.builder(
              controller: ctrl,
              itemCount: banners.length,
              onPageChanged: (i) => setState(() => index = i),
              itemBuilder: (_, i) => _Slide(b: banners[i], active: i == index),
            ),
            if (banners.length > 1)
              Positioned(
                bottom: 8, left: 0, right: 0,
                child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                  for (var k = 0; k < banners.length; k++)
                    AnimatedContainer(duration: const Duration(milliseconds: 300), margin: const EdgeInsets.symmetric(horizontal: 3), width: k == index ? 18 : 6, height: 6, decoration: BoxDecoration(color: k == index ? Colors.white : Colors.white60, borderRadius: BorderRadius.circular(3))),
                ]),
              ),
          ]),
        ),
      ),
    );
  }
}

class _Slide extends StatelessWidget {
  final Map b;
  final bool active;
  const _Slide({required this.b, required this.active});

  @override
  Widget build(BuildContext context) {
    final anim = b['animation'] ?? 'slide';
    final img = (b['mobileImage'] ?? '').toString().isNotEmpty ? b['mobileImage'] : b['image'];
    final double scaleTo = anim == 'kenburns' ? 1.12 : 1.0;
    final double scaleFrom = anim == 'zoom' ? 1.15 : 1.0;
    return GestureDetector(
      onTap: () {
        api.post('/banners/${b['_id']}/click').catchError((_) => <String, dynamic>{});
        openLink(context, b['link']);
      },
      child: Stack(fit: StackFit.expand, children: [
        TweenAnimationBuilder<double>(
          key: ValueKey('${b['_id']}$active'),
          tween: Tween(begin: active ? scaleFrom : 1.0, end: active ? scaleTo : 1.0),
          duration: Duration(milliseconds: anim == 'kenburns' ? 7000 : 700),
          curve: Curves.easeOut,
          builder: (_, v, child) => Transform.scale(scale: v, child: child),
          child: AnimatedOpacity(opacity: anim == 'fade' && !active ? 0.4 : 1, duration: const Duration(milliseconds: 500), child: NetImg(img)),
        ),
        if ((b['title'] ?? '').toString().isNotEmpty)
          Container(
            decoration: const BoxDecoration(gradient: LinearGradient(colors: [Color(0x99000000), Color(0x00000000)])),
            padding: const EdgeInsets.all(16),
            alignment: Alignment.centerLeft,
            child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(b['title'], style: const TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900)),
              if ((b['subtitle'] ?? '').toString().isNotEmpty) Text(b['subtitle'], style: const TextStyle(color: Colors.white70, fontSize: 12)),
            ]),
          ),
        if (b['isSponsored'] == true)
          Positioned(top: 8, right: 8, child: Container(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2), decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(4)), child: const Text('SPONSORED', style: TextStyle(color: Colors.white, fontSize: 9, fontWeight: FontWeight.w800)))),
      ]),
    );
  }
}
