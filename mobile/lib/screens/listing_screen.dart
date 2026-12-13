import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import '../core/api.dart';
import '../core/theme.dart';
import '../providers/app_provider.dart';
import '../providers/auth_provider.dart';
import 'login_screen.dart';
import '../widgets/banner_carousel.dart';
import '../widgets/ad_card.dart';
import '../widgets/common.dart';

class ListingScreen extends StatefulWidget {
  final String? category;
  final String? title;
  final bool autofocusSearch;
  final String? initialQuery;
  final Map<String, String>? initialFilters;
  const ListingScreen({super.key, this.category, this.title, this.autofocusSearch = false, this.initialQuery, this.initialFilters});
  @override
  State<ListingScreen> createState() => _ListingScreenState();
}

const _sorts = {'newest': 'Featured & newest', 'latest': 'Recently boosted', 'price_asc': 'Price: Low to High', 'price_desc': 'Price: High to Low', 'popular': 'Most viewed'};

class _ListingScreenState extends State<ListingScreen> {
  final _q = TextEditingController();
  final _scroll = ScrollController();
  late String? category = widget.category;
  late Map<String, String> filters = {...?widget.initialFilters};
  List suggestions = [];
  Timer? _debounce;
  String sort = 'newest';
  List ads = [];
  int total = 0, page = 1, pages = 1;
  bool loading = false, more = false, searched = false;

  @override
  void initState() {
    super.initState();
    if (widget.initialQuery != null) _q.text = widget.initialQuery!;
    _scroll.addListener(() {
      if (_scroll.position.pixels > _scroll.position.maxScrollExtent - 400) _loadMore();
    });
    if (!widget.autofocusSearch) WidgetsBinding.instance.addPostFrameCallback((_) => _load());
  }

  @override
  void dispose() {
    _debounce?.cancel();
    _q.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Map<String, dynamic> _params(int p) {
    final city = context.read<AppProvider>().location?['city'];
    return {
      'page': p,
      'limit': 20,
      'sort': sort,
      if (_q.text.trim().isNotEmpty) 'q': _q.text.trim(),
      'category': ?category,
      'city': ?city,
      ...filters,
    };
  }

  void _onType(String v) {
    _debounce?.cancel();
    if (v.trim().length < 2) {
      setState(() => suggestions = []);
      return;
    }
    _debounce = Timer(const Duration(milliseconds: 250), () async {
      try {
        final d = await api.get('/ads/meta/suggest', {'q': v.trim()});
        if (mounted) setState(() => suggestions = [...(d['suggestions'] as List)]);
      } catch (_) {}
    });
  }

  Future<void> _saveSearch() async {
    final auth = context.read<AuthProvider>();
    if (!auth.loggedIn) return LoginScreen.open(context);
    final city = context.read<AppProvider>().location?['city'];
    final params = {if (_q.text.trim().isNotEmpty) 'q': _q.text.trim(), 'category': ?category, 'city': ?city, ...filters};
    try {
      await api.post('/saved-searches', {'label': '${_q.text.trim().isNotEmpty ? _q.text.trim() : (widget.title ?? 'All ads')}${city != null ? ' in $city' : ''}', 'params': params});
      if (mounted) toast(context, 'Search saved');
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
  }

  Future<void> _load() async {
    setState(() {
      suggestions = [];
      loading = true;
      searched = true;
    });
    try {
      final d = await api.get('/ads', _params(1));
      ads = d['ads'] as List;
      total = (d['total'] as num).toInt();
      pages = (d['pages'] as num).toInt();
      page = 1;
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => loading = false);
  }

  Future<void> _loadMore() async {
    if (more || loading || page >= pages) return;
    setState(() => more = true);
    try {
      final d = await api.get('/ads', _params(page + 1));
      ads = [...ads, ...d['ads'] as List];
      page++;
    } catch (_) {}
    if (mounted) setState(() => more = false);
  }

  List<Map> _fields() {
    if (category == null) return [];
    final f = context.read<AppProvider>().find(category!);
    if (f == null) return [];
    final root = (f['parent'] ?? f['category']) as Map;
    final list = <Map>[...(root['fields'] as List? ?? []).cast<Map>()];
    if (f['parent'] != null) list.addAll(((f['category'] as Map)['fields'] as List? ?? []).cast<Map>());
    return list.where((x) => x['type'] == 'select' && x['filterable'] != false).toList();
  }

  Future<void> _openFilters() async {
    final res = await showModalBottomSheet<Map<String, String>>(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (_) => _FilterSheet(initial: filters, fields: _fields(), isJobs: category == 'jobs'),
    );
    if (res != null) {
      filters = res;
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppProvider>();
    final loc = app.location?['city'];
    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: SizedBox(
          height: 44,
          child: TextField(
            controller: _q,
            autofocus: widget.autofocusSearch,
            textInputAction: TextInputAction.search,
            onSubmitted: (_) => _load(),
            onChanged: _onType,
            decoration: InputDecoration(
              hintText: widget.title != null ? 'Search in ${widget.title}' : 'Find Cars, Mobiles and more...',
              contentPadding: const EdgeInsets.symmetric(horizontal: 12),
              suffixIcon: IconButton(icon: const Icon(Icons.search), onPressed: _load),
            ),
          ),
        ),
        actions: [IconButton(tooltip: 'Save search', onPressed: _saveSearch, icon: const Icon(Icons.bookmark_add_outlined)), const SizedBox(width: 4)],
      ),
      body: Column(children: [
        if (suggestions.isNotEmpty)
          Container(
            color: Colors.white,
            child: Column(children: [
              for (final s in suggestions)
                ListTile(dense: true, leading: const Icon(Icons.search, size: 20), title: Text(s.toString()), onTap: () { _q.text = s.toString(); _load(); }),
              const Divider(),
            ]),
          ),
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
          child: Row(children: [
            Expanded(
              child: Text(
                searched ? '$total results${widget.title != null ? ' in ${widget.title}' : ''}${loc != null ? ' · $loc' : ''}' : 'Search for anything',
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontSize: 13, color: AppColors.muted),
              ),
            ),
            PopupMenuButton<String>(
              initialValue: sort,
              onSelected: (v) {
                sort = v;
                _load();
              },
              itemBuilder: (_) => _sorts.entries.map((e) => PopupMenuItem(value: e.key, child: Text(e.value))).toList(),
              child: const Padding(padding: EdgeInsets.all(8), child: Row(children: [Icon(Icons.sort, size: 20), SizedBox(width: 4), Text('Sort', style: TextStyle(fontWeight: FontWeight.w700))])),
            ),
            TextButton.icon(
              onPressed: _openFilters,
              icon: Badge(isLabelVisible: filters.isNotEmpty, label: Text('${filters.length}'), child: const Icon(Icons.tune, size: 20)),
              label: const Text('Filters', style: TextStyle(fontWeight: FontWeight.w700)),
            ),
          ]),
        ),
        Expanded(
          child: loading
              ? const Center(child: CircularProgressIndicator())
              : !searched
                  ? const EmptyView(icon: Icons.search, title: 'What are you looking for?', text: 'Search cars, mobiles, bikes, furniture and more')
                  : ads.isEmpty
                      ? const EmptyView(icon: Icons.search_off, title: "Oops... we didn't find anything", text: 'Try searching for something more general or change the filters')
                      : RefreshIndicator(
                          onRefresh: _load,
                          child: CustomScrollView(controller: _scroll, slivers: [
                            const SliverToBoxAdapter(child: BannerCarousel(placement: 'listing_top', aspect: 5, padding: EdgeInsets.fromLTRB(12, 12, 12, 0))),
                            SliverPadding(
                              padding: const EdgeInsets.all(12),
                              sliver: SliverGrid(
                                gridDelegate: adGridDelegate,
                                delegate: SliverChildBuilderDelegate((_, i) => i >= ads.length ? const Center(child: CircularProgressIndicator()) : AdCard(ad: ads[i]), childCount: ads.length + (more ? 1 : 0)),
                              ),
                            ),
                          ]),
                        ),
        ),
      ]),
    );
  }
}

class _FilterSheet extends StatefulWidget {
  final Map<String, String> initial;
  final List<Map> fields;
  final bool isJobs;
  const _FilterSheet({required this.initial, required this.fields, required this.isJobs});
  @override
  State<_FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends State<_FilterSheet> {
  late final Map<String, String> f = Map.of(widget.initial);
  late final min = TextEditingController(text: widget.initial['minPrice']);
  late final max = TextEditingController(text: widget.initial['maxPrice']);

  Widget _chips(String key, List<String> options, {List<String>? labels}) => Wrap(spacing: 8, runSpacing: 8, children: [
        for (var i = 0; i < options.length; i++)
          ChoiceChip(
            label: Text(labels?[i] ?? options[i]),
            selected: f[key] == options[i],
            onSelected: (s) => setState(() => s ? f[key] = options[i] : f.remove(key)),
          ),
      ]);

  @override
  Widget build(BuildContext context) {
    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.8,
      maxChildSize: 0.95,
      builder: (_, ctrl) => Column(children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 8, 0),
          child: Row(children: [
            const Text('Filters', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            const Spacer(),
            TextButton(onPressed: () => setState(() { f.clear(); min.clear(); max.clear(); }), child: const Text('Clear all')),
          ]),
        ),
        Expanded(
          child: ListView(controller: ctrl, padding: EdgeInsets.fromLTRB(16, 8, 16, 16 + MediaQuery.of(context).viewInsets.bottom), children: [
            const Text('Budget', style: TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            Row(children: [
              Expanded(child: TextField(controller: min, keyboardType: TextInputType.number, inputFormatters: [FilteringTextInputFormatter.digitsOnly], decoration: const InputDecoration(hintText: 'Min ₹'))),
              const SizedBox(width: 10),
              Expanded(child: TextField(controller: max, keyboardType: TextInputType.number, inputFormatters: [FilteringTextInputFormatter.digitsOnly], decoration: const InputDecoration(hintText: 'Max ₹'))),
            ]),
            const SizedBox(height: 20),
            const Text('Posted', style: TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            _chips('postedWithin', ['1', '7', '30'], labels: ['24 hours', '7 days', '30 days']),
            const SizedBox(height: 12),
            SwitchListTile(contentPadding: EdgeInsets.zero, value: f['featured'] == 'true', onChanged: (v) => setState(() => v ? f['featured'] = 'true' : f.remove('featured')), title: const Text('Featured ads only')),
            if (!widget.isJobs) ...[
              const SizedBox(height: 20),
              const Text('Condition', style: TextStyle(fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              _chips('condition', ['new', 'used'], labels: ['New', 'Used']),
            ],
            for (final fd in widget.fields) ...[
              const SizedBox(height: 20),
              Text(fd['label'], style: const TextStyle(fontWeight: FontWeight.w800)),
              const SizedBox(height: 8),
              _chips('attr_${fd['key']}', List<String>.from(fd['options'] ?? [])),
            ],
          ]),
        ),
        SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: ElevatedButton(
              onPressed: () {
                min.text.isEmpty ? f.remove('minPrice') : f['minPrice'] = min.text;
                max.text.isEmpty ? f.remove('maxPrice') : f['maxPrice'] = max.text;
                Navigator.pop(context, f);
              },
              child: const Text('Show results'),
            ),
          ),
        ),
      ]),
    );
  }
}
