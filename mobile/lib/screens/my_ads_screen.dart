import 'package:material_ui/material_ui.dart';
import '../core/api.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../widgets/ad_card.dart';
import '../widgets/common.dart';
import 'ad_detail_screen.dart';
import 'post_ad_screen.dart';
import 'premium_screens.dart';

class MyAdsScreen extends StatelessWidget {
  const MyAdsScreen({super.key});
  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('My Ads'),
          bottom: const TabBar(labelColor: AppColors.brand, indicatorColor: AppColors.brand, labelStyle: TextStyle(fontWeight: FontWeight.w800), tabs: [Tab(text: 'ADS'), Tab(text: 'FAVOURITES')]),
        ),
        body: const TabBarView(children: [_MyAdsList(), _Favorites()]),
      ),
    );
  }
}

class _MyAdsList extends StatefulWidget {
  const _MyAdsList();
  @override
  State<_MyAdsList> createState() => _MyAdsListState();
}

class _MyAdsListState extends State<_MyAdsList> with AutomaticKeepAliveClientMixin {
  List? ads;
  String tab = '';
  static const tabs = {'': 'All', 'active': 'Active', 'pending': 'In review', 'sold': 'Sold', 'inactive': 'Inactive', 'rejected': 'Rejected', 'expired': 'Expired'};

  @override
  bool get wantKeepAlive => true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final d = await api.get('/ads/mine/list');
      if (mounted) setState(() => ads = d['ads'] as List);
    } catch (e) {
      if (mounted) {
        setState(() => ads ??= []);
        toast(context, e.toString(), error: true);
      }
    }
  }

  Future<void> _status(Map ad, String status) async {
    try {
      await api.patch('/ads/${ad['_id']}/status', {'status': status});
      if (mounted) toast(context, status == 'sold' ? 'Marked as sold' : status == 'inactive' ? 'Ad deactivated' : 'Ad republished');
      _load();
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
  }

  Future<void> _delete(Map ad) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Delete ad?'),
        content: const Text('This will permanently delete your ad.'),
        actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancel')), TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Delete', style: TextStyle(color: Colors.red)))],
      ),
    );
    if (ok != true) return;
    try {
      await api.delete('/ads/${ad['_id']}');
      _load();
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    super.build(context);
    if (ads == null) return const Center(child: CircularProgressIndicator());
    final list = tab.isEmpty ? ads! : ads!.where((a) => a['status'] == tab).toList();
    return Column(children: [
      SizedBox(
        height: 52,
        child: ListView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
          children: [
            for (final t in tabs.entries)
              Padding(
                padding: const EdgeInsets.only(right: 6),
                child: ChoiceChip(
                  label: Text('${t.value} (${t.key.isEmpty ? ads!.length : ads!.where((a) => a['status'] == t.key).length})'),
                  selected: tab == t.key,
                  onSelected: (_) => setState(() => tab = t.key),
                ),
              ),
          ],
        ),
      ),
      Expanded(
        child: RefreshIndicator(
          onRefresh: _load,
          child: list.isEmpty
              ? ListView(children: [
                  EmptyView(
                    icon: Icons.inventory_2_outlined,
                    title: ads!.isEmpty ? "You haven't listed anything yet" : 'No ads here',
                    text: "Let go of what you don't use anymore",
                    action: ElevatedButton(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CategoryPickScreen())).then((_) => _load()), child: const Text('Start selling')),
                  ),
                ])
              : ListView.separated(
                  padding: const EdgeInsets.all(12),
                  itemCount: list.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 10),
                  itemBuilder: (_, i) => _tile(list[i]),
                ),
        ),
      ),
    ]);
  }

  Widget _tile(Map a) {
    final status = a['status'].toString();
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(12),
        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => AdDetailScreen(id: a['_id']))).then((_) => _load()),
        child: Padding(
          padding: const EdgeInsets.all(10),
          child: Column(children: [
            Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
              ClipRRect(borderRadius: BorderRadius.circular(8), child: NetImg((a['images'] as List).isEmpty ? null : a['images'][0], width: 90, height: 72)),
              const SizedBox(width: 10),
              Expanded(
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Row(children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                      decoration: BoxDecoration(color: (kStatusColors[status] ?? Colors.grey).withValues(alpha: 0.12), borderRadius: BorderRadius.circular(4)),
                      child: Text(status == 'pending' ? 'IN REVIEW' : status.toUpperCase(), style: TextStyle(fontSize: 10, fontWeight: FontWeight.w800, color: kStatusColors[status])),
                    ),
                    if (a['isFeatured'] == true) ...[
                      const SizedBox(width: 6),
                      Container(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2), decoration: BoxDecoration(color: AppColors.accent, borderRadius: BorderRadius.circular(4)), child: const Text('FEATURED', style: TextStyle(fontSize: 10, color: Colors.white, fontWeight: FontWeight.w800))),
                    ],
                  ]),
                  const SizedBox(height: 4),
                  Text(a['title'], maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600)),
                  Text(price(a['price']), style: const TextStyle(fontWeight: FontWeight.w900)),
                  Text('Posted ${dateText(a['createdAt'])}', style: const TextStyle(fontSize: 11, color: AppColors.muted)),
                ]),
              ),
              PopupMenuButton<String>(
                onSelected: (v) async {
                  if (v == 'edit') {
                    await Navigator.push(context, MaterialPageRoute(builder: (_) => PostAdFormScreen(editId: a['_id'])));
                    _load();
                  } else if (v == 'delete') {
                    _delete(a);
                  } else {
                    _status(a, v);
                  }
                },
                itemBuilder: (_) => [
                  if (status != 'sold') const PopupMenuItem(value: 'edit', child: Text('Edit')),
                  if (status == 'active') const PopupMenuItem(value: 'inactive', child: Text('Deactivate')),
                  const PopupMenuItem(value: 'delete', child: Text('Delete', style: TextStyle(color: Colors.red))),
                ],
              ),
            ]),
            if (a['isFeatured'] == true && a['featuredUntil'] != null)
              Padding(padding: const EdgeInsets.only(top: 6), child: Text('Featured till ${dateText(a['featuredUntil'])}', style: const TextStyle(color: AppColors.accent, fontSize: 12, fontWeight: FontWeight.w700))),
            if (((a['boost'] as Map?)?['remaining'] ?? 0) > 0)
              Padding(padding: const EdgeInsets.only(top: 4), child: Text('${a['boost']['remaining']} auto boosts left', style: const TextStyle(color: AppColors.brand, fontSize: 12, fontWeight: FontWeight.w700))),
            if (status == 'rejected' && (a['rejectReason'] ?? '').toString().isNotEmpty)
              Padding(padding: const EdgeInsets.only(top: 6), child: Text('Reason: ${a['rejectReason']}', style: const TextStyle(color: Colors.red, fontSize: 12))),
            const Divider(height: 20),
            Row(children: [
              const Icon(Icons.visibility_outlined, size: 16, color: AppColors.muted),
              Text(' ${a['views']}  ', style: const TextStyle(fontSize: 12)),
              const Icon(Icons.favorite_border, size: 16, color: AppColors.muted),
              Text(' ${a['favoritesCount']}  ', style: const TextStyle(fontSize: 12)),
              const Icon(Icons.chat_bubble_outline, size: 16, color: AppColors.muted),
              Text(' ${a['chatCount'] ?? 0}', style: const TextStyle(fontSize: 12)),
              const Spacer(),
              if (status == 'active') ...[
                TextButton(onPressed: () => _status(a, 'sold'), child: const Text('Mark as sold')),
                FilledButton(
                  style: FilledButton.styleFrom(backgroundColor: AppColors.accent, visualDensity: VisualDensity.compact),
                  onPressed: () async {
                    final ok = await Navigator.push(context, MaterialPageRoute(builder: (_) => SellFasterScreen(ad: a)));
                    if (ok == true) _load();
                  },
                  child: const Text('Sell faster'),
                ),
              ],
              if (status == 'inactive' || status == 'expired') FilledButton(onPressed: () => _status(a, 'active'), child: const Text('Republish')),
            ]),
          ]),
        ),
      ),
    );
  }
}

class _Favorites extends StatefulWidget {
  const _Favorites();
  @override
  State<_Favorites> createState() => _FavoritesState();
}

class _FavoritesState extends State<_Favorites> {
  List? ads;
  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final d = await api.get('/users/me/favorites');
      if (mounted) setState(() => ads = d['ads'] as List);
    } catch (_) {
      if (mounted) setState(() => ads = []);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (ads == null) return const Center(child: CircularProgressIndicator());
    return RefreshIndicator(
      onRefresh: _load,
      child: ads!.isEmpty
          ? ListView(children: const [EmptyView(icon: Icons.favorite_border, title: "You haven't liked any ads yet", text: 'Tap the heart on any ad to save it here')])
          : GridView.builder(
              padding: const EdgeInsets.all(12),
              gridDelegate: adGridDelegate,
              itemCount: ads!.length,
              itemBuilder: (_, i) => AdCard(ad: ads![i], onUnfavorite: () => setState(() => ads!.removeAt(i))),
            ),
    );
  }
}
