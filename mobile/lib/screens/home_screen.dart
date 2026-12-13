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
import 'premium_screens.dart';

class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});
  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  final _scroll = ScrollController();
  List ads = [];
  List banners = [];
  List featured = [];
  int page = 1, pages = 1;
  bool loading = true, more = false;
  String? error;
  String? _city;

  @override
  void initState() {
    super.initState();
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 400) _loadMore();
    });
    api.get('/banners').then((d) => mounted ? setState(() => banners = d['banners'] as List) : null).catchError((_) => null);
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final city = context.watch<AppProvider>().location?['city'];
    if (city != _city || (loading && ads.isEmpty && error == null)) {
      _city = city;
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
        api.get('/ads', {'page': 1, 'limit': 20, 'sort': 'latest', 'city': ?_city}),
        api.get('/ads', {'featured': 'true', 'limit': 12, 'city': ?_city}),
      ]);
      final d = r[0];
      featured = r[1]['ads'] as List;
      ads = d['ads'] as List;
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
      final d = await api.get('/ads', {'page': page + 1, 'limit': 20, 'sort': 'latest', 'city': ?_city});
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
            await Future.wait([_load(), app.loadCategories()]);
          },
          child: CustomScrollView(controller: _scroll, slivers: [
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
            if (banners.isEmpty)
              SliverToBoxAdapter(
                child: Container(
                  margin: const EdgeInsets.fromLTRB(16, 14, 16, 0),
                  padding: const EdgeInsets.all(18),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(16),
                    gradient: const LinearGradient(colors: [AppColors.brandDark, AppColors.brand, Color(0xFF2F80ED)]),
                  ),
                  child: Row(children: [
                    Expanded(
                      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                        const Text('BUY • SELL • CONNECT', style: TextStyle(color: Colors.white70, fontSize: 11, fontWeight: FontWeight.w800, letterSpacing: 1.5)),
                        const SizedBox(height: 6),
                        const Text('Har Deal, Ek Nayi Shuruaat', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900)),
                        const SizedBox(height: 4),
                        const Text('Post your ad for free in 2 minutes', style: TextStyle(color: Colors.white70, fontSize: 13)),
                      ]),
                    ),
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14)),
                      child: Image.asset('assets/brand/logo_icon.png', height: 56),
                    ),
                  ]),
                ),
              ),
            if (banners.isNotEmpty)
              SliverToBoxAdapter(
                child: SizedBox(
                  height: MediaQuery.of(context).size.width * 0.92 / 4 + 12,
                  child: PageView(
                    controller: PageController(viewportFraction: 0.92),
                    children: [
                      for (final b in banners)
                        Padding(padding: const EdgeInsets.fromLTRB(4, 12, 4, 0), child: ClipRRect(borderRadius: BorderRadius.circular(12), child: NetImg(b['image']))),
                    ],
                  ),
                ),
              ),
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
            SliverToBoxAdapter(
              child: SizedBox(
                height: 102,
                child: app.categories.isEmpty
                    ? const Center(child: CircularProgressIndicator())
                    : ListView.separated(
                        scrollDirection: Axis.horizontal,
                        padding: const EdgeInsets.symmetric(horizontal: 12),
                        itemCount: app.categories.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 4),
                        itemBuilder: (_, i) {
                          final c = app.categories[i];
                          return InkWell(
                            borderRadius: BorderRadius.circular(12),
                            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ListingScreen(category: c['slug'], title: c['name']))),
                            child: SizedBox(
                              width: 80,
                              child: Column(children: [
                                Container(
                                  width: 58,
                                  height: 58,
                                  decoration: BoxDecoration(color: Colors.white, shape: BoxShape.circle, border: Border.all(color: AppColors.border)),
                                  child: Icon(categoryIcon(c['icon']), color: AppColors.brand, size: 28),
                                ),
                                const SizedBox(height: 6),
                                Text(c['name'], maxLines: 2, textAlign: TextAlign.center, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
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
            SliverToBoxAdapter(
              child: GestureDetector(
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PackagesScreen())),
                child: Container(
                  margin: const EdgeInsets.fromLTRB(16, 18, 16, 0),
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(gradient: const LinearGradient(colors: [AppColors.ink, AppColors.brand]), borderRadius: BorderRadius.circular(16)),
                  child: const Row(children: [
                    Icon(Icons.workspace_premium, color: Color(0xFFFCD34D), size: 36),
                    SizedBox(width: 12),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text('Sell up to 10x faster', style: TextStyle(color: Colors.white, fontSize: 16, fontWeight: FontWeight.w900)),
                      Text('Feature or boost your ad to the top', style: TextStyle(color: Colors.white70, fontSize: 12)),
                    ])),
                    Icon(Icons.chevron_right, color: Colors.white),
                  ]),
                ),
              ),
            ),
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 16, 16, 10),
                child: Text(_city == null ? 'Fresh recommendations' : 'Fresh recommendations in $_city', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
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
              leading: Icon(categoryIcon(c['icon']), color: AppColors.brand),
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
