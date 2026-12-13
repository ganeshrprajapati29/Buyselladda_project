import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:share_plus/share_plus.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/api.dart';
import '../core/config.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../widgets/ad_card.dart';
import '../widgets/common.dart';
import '../widgets/sheets.dart';
import 'chat_screen.dart';
import 'login_screen.dart';
import 'post_ad_screen.dart';
import 'premium_screens.dart';
import '../providers/app_provider.dart';
import '../widgets/banner_carousel.dart';
import 'profile_screen.dart';

class AdDetailScreen extends StatefulWidget {
  final String id;
  const AdDetailScreen({super.key, required this.id});
  @override
  State<AdDetailScreen> createState() => _AdDetailScreenState();
}

class _AdDetailScreenState extends State<AdDetailScreen> {
  Map? ad;
  List related = [];
  String? error;
  int imgIndex = 0;
  bool chatBusy = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final d = await api.get('/ads/${widget.id}');
      setState(() {
        ad = d['ad'];
        related = d['related'] as List;
        error = null;
      });
    } catch (e) {
      setState(() => error = e.toString());
    }
  }

  Future<void> _chat() async {
    final auth = context.read<AuthProvider>();
    if (!auth.loggedIn) return LoginScreen.open(context);
    setState(() => chatBusy = true);
    try {
      final d = await api.post('/chats', {'adId': ad!['_id']});
      if (mounted) Navigator.push(context, MaterialPageRoute(builder: (_) => ChatScreen(id: d['conversation']['_id'])));
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => chatBusy = false);
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (error != null) {
      return Scaffold(appBar: AppBar(), body: EmptyView(icon: Icons.error_outline, title: 'Ad not available', text: error));
    }
    if (ad == null) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));

    final a = ad!;
    final images = (a['images'] as List? ?? []).map((e) => e.toString()).toList();
    final seller = (a['seller'] as Map?) ?? {};
    final isOwner = a['isOwner'] == true;
    final attrs = Map<String, dynamic>.from(a['attributes'] as Map? ?? {});
    final fields = [...(a['category']?['fields'] as List? ?? []), ...(a['subcategory']?['fields'] as List? ?? [])];
    final details = <MapEntry<String, String>>[
      if ((a['condition'] ?? '') != '') MapEntry('Condition', a['condition'] == 'new' ? 'New' : 'Used'),
      for (final f in fields)
        if (attrs[f['key']] != null) MapEntry(f['label'].toString(), attrs[f['key']].toString()),
    ];
    final fav = auth.isFavorite(a['_id']);

    return Scaffold(
      backgroundColor: Colors.white,
      body: CustomScrollView(slivers: [
        SliverAppBar(
          expandedHeight: 300,
          pinned: true,
          backgroundColor: Colors.white,
          actions: [
            IconButton(icon: const Icon(Icons.share_outlined), onPressed: () => SharePlus.instance.share(ShareParams(text: '${a['title']} - ${price(a['price'])}\n${Config.baseUrl}/item/${a['_id']}'))),
            IconButton(
              icon: Icon(fav ? Icons.favorite : Icons.favorite_border, color: fav ? Colors.red : null),
              onPressed: () async {
                if (!auth.loggedIn) return LoginScreen.open(context);
                try {
                  await auth.toggleFavorite(a['_id']);
                } catch (e) {
                  if (context.mounted) toast(context, e.toString(), error: true);
                }
              },
            ),
          ],
          flexibleSpace: FlexibleSpaceBar(
            background: Container(
              color: const Color(0xFF0F172A),
              child: Stack(fit: StackFit.expand, children: [
                PageView.builder(
                  itemCount: images.isEmpty ? 1 : images.length,
                  onPageChanged: (i) => setState(() => imgIndex = i),
                  itemBuilder: (_, i) => GestureDetector(
                    onTap: images.isEmpty ? null : () => Navigator.push(context, MaterialPageRoute(builder: (_) => _Gallery(images: images, initial: i))),
                    child: NetImg(images.isEmpty ? null : images[i], fit: BoxFit.contain),
                  ),
                ),
                if (images.length > 1)
                  Positioned(
                    right: 12,
                    bottom: 12,
                    child: Container(
                      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(color: Colors.black54, borderRadius: BorderRadius.circular(4)),
                      child: Text('${imgIndex + 1} / ${images.length}', style: const TextStyle(color: Colors.white, fontSize: 12)),
                    ),
                  ),
              ]),
            ),
          ),
        ),
        SliverToBoxAdapter(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              if (a['status'] != 'active')
                Container(
                  width: double.infinity,
                  margin: const EdgeInsets.only(bottom: 12),
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(color: (kStatusColors[a['status']] ?? Colors.grey).withValues(alpha: 0.1), borderRadius: BorderRadius.circular(8)),
                  child: Text(
                    {'sold': 'This item has been sold', 'pending': 'This ad is under review', 'rejected': 'Rejected: ${a['rejectReason']}', 'inactive': 'This ad is deactivated', 'expired': 'This ad has expired'}[a['status']] ?? '',
                    style: TextStyle(color: kStatusColors[a['status']], fontWeight: FontWeight.w700),
                  ),
                ),
              Text(price(a['price']), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900)),
              if (a['negotiable'] == true) const Text('Negotiable', style: TextStyle(color: Color(0xFF16A34A), fontWeight: FontWeight.w700, fontSize: 12)),
              const SizedBox(height: 6),
              Text(a['title'], style: const TextStyle(fontSize: 16)),
              const SizedBox(height: 10),
              Row(children: [
                const Icon(Icons.location_on_outlined, size: 16, color: AppColors.muted),
                const SizedBox(width: 2),
                Expanded(child: Text(locText(a['location']), style: const TextStyle(color: AppColors.muted, fontSize: 13))),
                Text(timeAgo(a['createdAt']), style: const TextStyle(color: AppColors.muted, fontSize: 12)),
              ]),
              const SizedBox(height: 4),
              Text('${a['views']} views', style: const TextStyle(color: AppColors.muted, fontSize: 12)),
              const Divider(height: 32),
              if (details.isNotEmpty) ...[
                const Text('Details', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 10),
                for (final d in details)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    child: Row(children: [
                      Expanded(child: Text(d.key, style: const TextStyle(color: AppColors.muted))),
                      Expanded(child: Text(d.value, style: const TextStyle(fontWeight: FontWeight.w700))),
                    ]),
                  ),
                const Divider(height: 32),
              ],
              const Text('Description', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              Text(a['description'], style: const TextStyle(height: 1.5, color: Color(0xFF334155))),
              const Divider(height: 32),
              if (!isOwner)
                InkWell(
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ProfileScreen(id: seller['_id']))),
                  child: Row(children: [
                    Avatar(seller, size: 54),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        Row(children: [
                          Flexible(child: Text(seller['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 16))),
                          if (seller['isVerified'] == true) const Padding(padding: EdgeInsets.only(left: 4), child: Icon(Icons.verified, size: 16, color: AppColors.brandLight)),
                        ]),
                        Text('Member since ${dateText(seller['createdAt'])}', style: const TextStyle(color: AppColors.muted, fontSize: 12)),
                        Text('${seller['activeAds'] ?? 0} active ads', style: const TextStyle(color: AppColors.muted, fontSize: 12)),
                      ]),
                    ),
                    const Icon(Icons.chevron_right),
                  ]),
                ),
              const SizedBox(height: 16),
              Builder(builder: (context) {
                final maps = context.watch<AppProvider>().settings['maps'] as Map?;
                final key = (maps?['apiKey'] ?? '').toString();
                if (maps?['enabled'] != true || key.isEmpty) return const SizedBox.shrink();
                final q = Uri.encodeComponent('${locText(a['location'])}, India');
                final url = 'https://maps.googleapis.com/maps/api/staticmap?center=$q&zoom=13&size=640x300&scale=2&markers=color:0x0057E0%7C$q&key=$key';
                return Padding(
                  padding: const EdgeInsets.only(bottom: 16),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    const Text('Posted in', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                    const SizedBox(height: 8),
                    GestureDetector(
                      onTap: () => launchUrl(Uri.parse('https://www.google.com/maps/search/?api=1&query=$q'), mode: LaunchMode.externalApplication),
                      child: ClipRRect(borderRadius: BorderRadius.circular(12), child: Stack(children: [
                        AspectRatio(aspectRatio: 640 / 300, child: NetImg(url)),
                        Positioned(right: 8, bottom: 8, child: Container(padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 4)]), child: const Row(children: [Icon(Icons.map_outlined, size: 16, color: AppColors.brand), SizedBox(width: 4), Text('Open in Maps', style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700))]))),
                      ])),
                    ),
                  ]),
                );
              }),
              const BannerCarousel(placement: 'ad_detail', aspect: 16 / 9, padding: EdgeInsets.only(bottom: 16)),
              Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(color: const Color(0xFFF0FDF4), borderRadius: BorderRadius.circular(10)),
                child: const Row(children: [
                  Icon(Icons.shield_outlined, color: Color(0xFF16A34A)),
                  SizedBox(width: 10),
                  Expanded(child: Text('Meet in a safe public place. Never pay in advance or share OTPs.', style: TextStyle(fontSize: 12))),
                ]),
              ),
              Row(children: [
                Text('AD ID ${a['_id'].toString().substring(a['_id'].toString().length - 8).toUpperCase()}', style: const TextStyle(fontSize: 11, color: AppColors.muted)),
                const Spacer(),
                if (!isOwner)
                  TextButton.icon(
                    onPressed: () async {
                      if (!auth.loggedIn) return LoginScreen.open(context);
                      final ok = await showDialog<bool>(context: context, builder: (c) => AlertDialog(title: Text('Block ${seller['name']}?'), content: const Text("They won't be able to chat with you."), actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancel')), TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Block', style: TextStyle(color: Colors.red)))]));
                      if (ok != true) return;
                      try {
                        final d = await api.post('/users/${seller['_id']}/block');
                        if (context.mounted) toast(context, d['blocked'] == true ? 'Seller blocked' : 'Seller unblocked');
                      } catch (e) {
                        if (context.mounted) toast(context, e.toString(), error: true);
                      }
                    },
                    icon: const Icon(Icons.block, size: 16),
                    label: const Text('BLOCK', style: TextStyle(fontSize: 12)),
                  ),
                if (!isOwner)
                  TextButton.icon(
                    onPressed: () => auth.loggedIn ? showReportSheet(context, adId: a['_id']) : LoginScreen.open(context),
                    icon: const Icon(Icons.flag_outlined, size: 16),
                    label: const Text('REPORT THIS AD', style: TextStyle(fontSize: 12)),
                  ),
              ]),
              if (related.isNotEmpty) ...[
                const SizedBox(height: 10),
                const Text('Related ads', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                const SizedBox(height: 10),
                SizedBox(
                  height: 250,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    itemCount: related.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 10),
                    itemBuilder: (_, i) => SizedBox(width: 165, child: AdCard(ad: related[i])),
                  ),
                ),
              ],
              const SizedBox(height: 90),
            ]),
          ),
        ),
      ]),
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 10),
          decoration: const BoxDecoration(color: Colors.white, border: Border(top: BorderSide(color: AppColors.border))),
          child: isOwner
              ? Row(children: [
                  Expanded(
                    child: OutlinedButton(
                      onPressed: () async {
                        await Navigator.push(context, MaterialPageRoute(builder: (_) => PostAdFormScreen(editId: a['_id'])));
                        _load();
                      },
                      child: const Text('Edit'),
                    ),
                  ),
                  const SizedBox(width: 10),
                  if (a['status'] == 'active')
                    Expanded(
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(backgroundColor: AppColors.accent),
                        onPressed: () async {
                          final ok = await Navigator.push(context, MaterialPageRoute(builder: (_) => SellFasterScreen(ad: a)));
                          if (ok == true) _load();
                        },
                        child: const Text('Sell faster'),
                      ),
                    ),
                ])
              : a['status'] != 'active'
                  ? const SizedBox.shrink()
                  : Row(children: [
                      Expanded(
                        child: ElevatedButton.icon(
                          onPressed: chatBusy ? null : _chat,
                          icon: const Icon(Icons.chat_bubble_outline),
                          label: const Text('Chat'),
                        ),
                      ),
                      if (seller['phone'] != null || !auth.loggedIn) ...[
                        const SizedBox(width: 10),
                        Expanded(
                          child: OutlinedButton.icon(
                            onPressed: () => auth.loggedIn ? launchUrl(Uri.parse('tel:+91${seller['phone']}')) : LoginScreen.open(context),
                            icon: const Icon(Icons.call_outlined),
                            label: const Text('Call'),
                          ),
                        ),
                      ],
                    ]),
        ),
      ),
    );
  }
}

class _Gallery extends StatelessWidget {
  final List<String> images;
  final int initial;
  const _Gallery({required this.images, required this.initial});
  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: Colors.black,
        appBar: AppBar(backgroundColor: Colors.black, foregroundColor: Colors.white),
        body: PageView.builder(
          controller: PageController(initialPage: initial),
          itemCount: images.length,
          itemBuilder: (_, i) => InteractiveViewer(child: Center(child: NetImg(images[i], fit: BoxFit.contain))),
        ),
      );
}
