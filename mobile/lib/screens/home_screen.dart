import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../core/api.dart';
import '../core/theme.dart';
import '../providers/app_provider.dart';
import '../providers/auth_provider.dart';
import '../widgets/ad_card.dart';
import '../widgets/common.dart';
import 'listing_screen.dart';
import 'location_sheet.dart';
import 'notifications_screen.dart';
import '../widgets/banner_carousel.dart';
import '../widgets/festival.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _scroll = ScrollController();
  List ads = [];
  List featured = [];
  int page = 1, pages = 1;
  bool loading = true, more = false;
  String? error;
  String? _city, _state;
  String _scope = 'all';
  Map<String, dynamic> get _loc => _city == null ? {} : {'city': _city, 'state': ?_state, 'nearby': '1'};

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 400) _loadMore();
    });
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final loc = context.watch<AppProvider>().location;
    final city = loc?['city'];
    if (city != _city || (loading && ads.isEmpty && error == null)) {
      _city = city;
      _state = loc?['state'];
      _load();
    }
  }

  Future<void> _load() async {
    setState(() {
      loading = true;
      error = null;
    });
    try {
      final r = await Future.wait([
        api.get('/ads', {'page': 1, 'limit': 20, 'sort': 'latest', ..._loc}),
        api.get('/ads', {'featured': 'true', 'limit': 12, ..._loc}),
      ]);
      final d = r[0];
      featured = r[1]['ads'] as List;
      ads = d['ads'] as List;
      _scope = (d['scope'] as String?) ?? 'all';
      page = 1;
      pages = (d['pages'] as num).toInt();
    } catch (e) {
      error = e.toString();
    }
    if (mounted) setState(() => loading = false);
  }

  Future<void> _loadMore() async {
    if (more || loading || page >= pages) return;
    setState(() => more = true);
    try {
      final d = await api.get('/ads', {'page': page + 1, 'limit': 20, 'sort': 'latest', ..._loc});
      ads = [...ads, ...d['ads'] as List];
      page++;
    } catch (_) {}
    if (mounted) setState(() => more = false);
  }

  @override
  void dispose() {
    _scroll.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppProvider>();
    final auth = context.watch<AuthProvider>();
    final loc = app.location;

    return Scaffold(
      body: SafeArea(
        child: RefreshIndicator(
          onRefresh: () async {
            BannerCarousel.clearCache();
            await Future.wait([_load(), app.loadCategories()]);
          },
          child: CustomScrollView(controller: _scroll, slivers: [
            const SliverToBoxAdapter(child: FestivalStrip()),
            SliverToBoxAdapter(
              child: Container(
                color: Colors.white,
                padding: const EdgeInsets.fromLTRB(16, 10, 8, 12),
                child: Column(children: [
                  Row(children: [
                    const Logo(size: 24),
                    const Spacer(),
                    if (auth.loggedIn)
                      IconButton(
                        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsScreen())),
                        icon: Badge(isLabelVisible: auth.unreadNotifs > 0, label: Text('${auth.unreadNotifs}'), backgroundColor: AppColors.accent, child: const Icon(Icons.notifications_none, color: AppColors.brand)),
                      ),
                  ]),
                  InkWell(
                    onTap: () => showLocationSheet(context),
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: Row(children: [
                        const Icon(Icons.location_on_outlined, size: 20, color: AppColors.brand),
                        const SizedBox(width: 4),
                        Flexible(child: Text(loc == null ? 'All India' : '${loc['city']}, ${loc['state']}', overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700))),
                        const Icon(Icons.keyboard_arrow_down),
                      ]),
                    ),
                  ),
                  const SizedBox(height: 6),
                  Padding(
                    padding: const EdgeInsets.only(right: 8),
                    child: InkWell(
                      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const ListingScreen(autofocusSearch: true))),
                      borderRadius: BorderRadius.circular(10),
                      child: Container(
                        height: 48,
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        decoration: BoxDecoration(border: Border.all(color: AppColors.brand, width: 1.5), borderRadius: BorderRadius.circular(10)),
                        child: const Row(children: [
                          Icon(Icons.search, color: AppColors.brand),
                          SizedBox(width: 10),
                          Text('Find Cars, Mobile Phones and more...', style: TextStyle(color: AppColors.muted)),
                        ]),
                      ),
                    ),
                  ),
                ]),
              ),
            ),
            const SliverToBoxAdapter(child: BannerCarousel(placement: 'home_hero')),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 18, 16, 8),
                child: Row(children: [
                  const Text('Browse categories', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                  const Spacer(),
                  TextButton(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const AllCategoriesScreen())), child: const Text('See all')),
                ]),
              ),
            ),
            // OLX style: 3D icon on a soft tile with the name below
            SliverPadding(
              padding: const EdgeInsets.symmetric(horizontal: 12),
              sliver: app.categories.isEmpty
                  ? const SliverToBoxAdapter(child: SizedBox(height: 100, child: Center(child: CircularProgressIndicator())))
                  : SliverGrid(
                      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 4, mainAxisSpacing: 6, crossAxisSpacing: 8, childAspectRatio: 0.74),
                      delegate: SliverChildBuilderDelegate(
                        childCount: app.categories.length,
                        (_, i) {
                          final c = app.categories[i];
                          return TweenAnimationBuilder<double>(
                            tween: Tween(begin: 0, end: 1),
                            duration: Duration(milliseconds: 300 + i * 45),
                            curve: Curves.easeOut,
                            builder: (_, v, child) => Opacity(opacity: v, child: Transform.translate(offset: Offset(0, 10 * (1 - v)), child: child)),
                            child: InkWell(
                              borderRadius: BorderRadius.circular(16),
                              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ListingScreen(category: c['slug'], title: c['name']))),
                              child: Column(children: [
                                AspectRatio(
                                  aspectRatio: 1,
                                  child: Container(
                                    decoration: BoxDecoration(color: const Color(0xFFF1F4F8), borderRadius: BorderRadius.circular(16)),
                                    padding: const EdgeInsets.all(14),
                                    child: CategoryIconImage(c),
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(c['name'], maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11.5, fontWeight: FontWeight.w600, height: 1.15)),
                              ]),
                            ),
                          );
                        },
                      ),
                    ),
            ),
            if (featured.isNotEmpty) ...[
              const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.fromLTRB(16, 18, 16, 10), child: Row(children: [Icon(Icons.auto_awesome, color: AppColors.accent), SizedBox(width: 6), Text('Featured listings', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800))]))),
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 250,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.symmetric(horizontal: 12),
                    itemCount: featured.length,
                    separatorBuilder: (_, _) => const SizedBox(width: 10),
                    itemBuilder: (_, i) => SizedBox(width: 165, child: AdCard(ad: featured[i])),
                  ),
                ),
              ),
            ],
            const SliverToBoxAdapter(child: BannerCarousel(placement: 'home_middle', aspect: 5, padding: EdgeInsets.fromLTRB(16, 18, 16, 0))),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 10),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  Text(_city == null || _scope == 'all' ? 'Fresh recommendations' : 'Fresh recommendations in ${_scope == 'city' ? _city : _state}', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
                  if (_city != null && _scope != 'city' && !loading)
                    Padding(
                      padding: const EdgeInsets.only(top: 4),
                      child: Text('No ads in $_city yet, showing ads from ${_scope == 'state' ? _state : 'all over India'}', style: TextStyle(fontSize: 13, color: Colors.grey.shade600)),
                    ),
                ]),
              ),
            ),
            if (loading)
              const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.all(40), child: Center(child: CircularProgressIndicator())))
            else if (error != null)
              SliverToBoxAdapter(child: EmptyView(icon: Icons.wifi_off, title: 'Could not load ads', text: error, action: OutlinedButton(onPressed: _load, child: const Text('Retry'))))
            else if (ads.isEmpty)
              const SliverToBoxAdapter(child: EmptyView(icon: Icons.inventory_2_outlined, title: 'No ads here yet', text: 'Try another location or be the first to post!'))
            else
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 20),
                sliver: SliverGrid(delegate: SliverChildBuilderDelegate((_, i) => AdCard(ad: ads[i]), childCount: ads.length), gridDelegate: adGridDelegate),
              ),
            if (more) const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.only(bottom: 30), child: Center(child: CircularProgressIndicator()))),
          ]),
        ),
      ),
    );
  }
}

class AllCategoriesScreen extends StatelessWidget {
  const AllCategoriesScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final cats = context.watch<AppProvider>().categories;
    return Scaffold(
      appBar: AppBar(title: const Text('All categories')),
      body: ListView.builder(
        itemCount: cats.length,
        itemBuilder: (_, i) {
          final c = cats[i];
          final children = c['children'] as List? ?? [];
          return Card(
            margin: const EdgeInsets.fromLTRB(12, 8, 12, 0),
            child: ExpansionTile(
              shape: const Border(),
              leading: SizedBox(width: 36, height: 36, child: CategoryIconImage(c)),
              title: Text(c['name'], style: const TextStyle(fontWeight: FontWeight.w700)),
              children: [
                ListTile(
                  title: Text('All in ${c['name']}', style: const TextStyle(fontWeight: FontWeight.w600, color: AppColors.brandLight)),
                  onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ListingScreen(category: c['slug'], title: c['name']))),
                ),
                for (final s in children)
                  ListTile(
                    title: Text(s['name']),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ListingScreen(category: s['slug'], title: s['name']))),
                  ),
              ],
            ),
          );
        },
      ),
    );
  }
}
