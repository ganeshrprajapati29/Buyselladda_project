import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/api.dart';
import '../core/config.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../providers/app_provider.dart';
import '../widgets/common.dart';

const _typeColors = {
  'featured': [Color(0xFFFF8201), Color(0xFFFBBF24)],
  'boost': [Color(0xFF0057E0), Color(0xFF38BDF8)],
  'bundle': [Color(0xFF0B8429), Color(0xFF34D399)],
  'ad_slots': [Color(0xFF7C3AED), Color(0xFFD946EF)],
};
const _typeIcons = {'featured': Icons.auto_awesome, 'boost': Icons.rocket_launch_outlined, 'bundle': Icons.workspace_premium_outlined, 'ad_slots': Icons.add_box_outlined};

/// Creates an order and completes payment. Test mode pays in-app; Razorpay opens the secure pay page.
/// Returns the paid order or null.
Future<Map?> buyPackage(BuildContext context, Map pkg, {String? adId, String? categoryId}) async {
  try {
    final d = await api.post('/payments/orders', {'packageId': pkg['_id'], 'adId': ?adId, 'categoryId': ?categoryId});
    if (!context.mounted) return null;
    final order = Map<String, dynamic>.from(d['order']);
    final checkout = d['checkout'] as Map? ?? {};
    if (order['status'] == 'paid') return order;
    if (checkout['mode'] != 'razorpay') {
      final ok = await showDialog<bool>(
        context: context,
        builder: (c) => AlertDialog(
          title: const Text('Confirm payment'),
          content: Text('Pay ${price(order['total'])} for "${pkg['name']}"?\n\nTest mode: no real money is charged.'),
          actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancel')), FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Pay now'))],
        ),
      );
      if (ok != true) return null;
      final r = await api.post('/payments/orders/${order['_id']}/test-pay');
      return Map<String, dynamic>.from(r['order']);
    }
    await launchUrl(Uri.parse('${Config.baseUrl}${d['payUrl']}'), mode: LaunchMode.externalApplication);
    if (!context.mounted) return null;
    return await showDialog<Map?>(context: context, barrierDismissible: false, builder: (_) => _WaitPayment(orderId: order['_id']));
  } catch (e) {
    if (context.mounted) toast(context, e.toString(), error: true);
    return null;
  }
}

class _WaitPayment extends StatefulWidget {
  final String orderId;
  const _WaitPayment({required this.orderId});
  @override
  State<_WaitPayment> createState() => _WaitPaymentState();
}

class _WaitPaymentState extends State<_WaitPayment> {
  Timer? _t;
  @override
  void initState() {
    super.initState();
    _t = Timer.periodic(const Duration(seconds: 3), (_) => _check());
  }

  @override
  void dispose() {
    _t?.cancel();
    super.dispose();
  }

  Future<void> _check() async {
    try {
      final d = await api.get('/payments/orders/${widget.orderId}');
      final o = Map<String, dynamic>.from(d['order']);
      if (!mounted) return;
      if (o['status'] == 'paid') Navigator.pop(context, o);
      if (o['status'] == 'failed' || o['status'] == 'cancelled') Navigator.pop(context, null);
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) => AlertDialog(
        title: const Text('Complete your payment'),
        content: const Row(children: [SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2.5)), SizedBox(width: 16), Expanded(child: Text('Finish the payment in the browser. This screen updates automatically.'))]),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, null), child: const Text('Cancel')),
          FilledButton(onPressed: _check, child: const Text('I have paid')),
        ],
      );
}

class PackageTile extends StatelessWidget {
  final Map pkg;
  final int gst;
  final VoidCallback onBuy;
  final bool busy;
  const PackageTile({super.key, required this.pkg, required this.gst, required this.onBuy, this.busy = false});

  @override
  Widget build(BuildContext context) {
    final colors = _typeColors[pkg['type']] ?? _typeColors['featured']!;
    final mrp = (pkg['mrp'] as num?) ?? 0;
    final p = (pkg['price'] as num?) ?? 0;
    final off = mrp > p ? ((mrp - p) / mrp * 100).round() : 0;
    final popular = pkg['isPopular'] == true;
    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: popular ? AppColors.accent : AppColors.border, width: popular ? 1.6 : 1)),
      clipBehavior: Clip.antiAlias,
      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(gradient: LinearGradient(colors: colors)),
          child: Row(children: [
            Icon(_typeIcons[pkg['type']] ?? Icons.star, color: Colors.white, size: 30),
            const SizedBox(width: 12),
            Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(pkg['name'] ?? '', style: const TextStyle(color: Colors.white, fontSize: 17, fontWeight: FontWeight.w900)),
              Text(pkg['description'] ?? '', style: const TextStyle(color: Colors.white70, fontSize: 12)),
            ])),
            if ((pkg['badge'] ?? '').toString().isNotEmpty)
              Container(padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3), decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)), child: Text(pkg['badge'].toString().toUpperCase(), style: TextStyle(color: colors[0], fontSize: 10, fontWeight: FontWeight.w900))),
          ]),
        ),
        Padding(
          padding: const EdgeInsets.all(16),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
              Text(price(p), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w900, color: AppColors.ink)),
              if (mrp > p) ...[const SizedBox(width: 8), Text(price(mrp), style: const TextStyle(color: AppColors.muted, decoration: TextDecoration.lineThrough))],
              if (off > 0) ...[const SizedBox(width: 8), Container(padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2), decoration: BoxDecoration(color: const Color(0xFFDCFCE7), borderRadius: BorderRadius.circular(4)), child: Text('$off% OFF', style: const TextStyle(color: Color(0xFF15803D), fontSize: 11, fontWeight: FontWeight.w800)))],
            ]),
            Text('+ $gst% GST · valid ${pkg['durationDays']} days', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
            const SizedBox(height: 10),
            for (final f in (pkg['features'] as List? ?? []))
              Padding(padding: const EdgeInsets.only(bottom: 4), child: Row(children: [const Icon(Icons.check_circle, size: 16, color: AppColors.green), const SizedBox(width: 6), Expanded(child: Text(f.toString(), style: const TextStyle(fontSize: 13)))])),
            const SizedBox(height: 10),
            ElevatedButton(
              style: popular ? ElevatedButton.styleFrom(backgroundColor: AppColors.accent) : null,
              onPressed: busy ? null : onBuy,
              child: busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white)) : Text(pkg['type'] == 'ad_slots' ? 'Buy pack' : 'Buy now'),
            ),
          ]),
        ),
      ]),
    );
  }
}

/// All packages. For promote packages the user picks one of their live ads.
class PackagesScreen extends StatefulWidget {
  final int initialTab;
  final String? categoryId;
  const PackagesScreen({super.key, this.initialTab = 0, this.categoryId});
  @override
  State<PackagesScreen> createState() => _PackagesScreenState();
}

class _PackagesScreenState extends State<PackagesScreen> {
  List? pkgs;
  int gst = 18;
  String? busy;
  late String? category = widget.categoryId;

  @override
  void initState() {
    super.initState();
    api.get('/packages').then((d) {
      if (mounted) setState(() { pkgs = d['packages'] as List; gst = (d['gstPercent'] as num?)?.toInt() ?? 18; });
    }).catchError((_) {
      if (mounted) setState(() => pkgs = []);
    });
  }

  Future<void> _buy(Map pkg) async {
    String? adId;
    if (pkg['type'] != 'ad_slots') {
      adId = await _pickAd();
      if (adId == null) return;
    }
    if (!mounted) return;
    setState(() => busy = pkg['_id']);
    final order = await buyPackage(context, pkg, adId: adId, categoryId: pkg['type'] == 'ad_slots' ? category : null);
    if (!mounted) return;
    setState(() => busy = null);
    if (order != null) {
      toast(context, 'Payment successful! ${pkg['name']} activated.');
      Navigator.push(context, MaterialPageRoute(builder: (_) => OrderDetailScreen(id: order['_id'])));
    }
  }

  Future<String?> _pickAd() async {
    List ads;
    try {
      ads = (await api.get('/ads/mine/list', {'active': 'true'}))['ads'] as List;
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
      return null;
    }
    if (!mounted) return null;
    if (ads.isEmpty) {
      toast(context, 'Post an ad first, then promote it', error: true);
      return null;
    }
    return showModalBottomSheet<String>(
      context: context,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (c) => SafeArea(
        child: ListView(shrinkWrap: true, padding: const EdgeInsets.all(12), children: [
          const Padding(padding: EdgeInsets.all(8), child: Text('Choose an ad to promote', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800))),
          for (final a in ads)
            ListTile(
              leading: ClipRRect(borderRadius: BorderRadius.circular(8), child: NetImg((a['images'] as List).isEmpty ? null : a['images'][0], width: 56, height: 48)),
              title: Text(a['title'], maxLines: 1, overflow: TextOverflow.ellipsis),
              subtitle: Text(price(a['price']), style: const TextStyle(fontWeight: FontWeight.w800)),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Navigator.pop(c, a['_id'].toString()),
            ),
        ]),
      ),
    );
  }

  Widget _list(bool slots) {
    if (pkgs == null) return const Center(child: CircularProgressIndicator());
    final list = pkgs!.where((p) => slots ? p['type'] == 'ad_slots' : p['type'] != 'ad_slots').toList();
    final cats = context.watch<AppProvider>().categories;
    return ListView(padding: const EdgeInsets.all(16), children: [
      if (slots) ...[
        const Text('You get free ads every month in each category. Buy a pack to post more.', style: TextStyle(color: AppColors.muted)),
        const SizedBox(height: 10),
        DropdownButtonFormField<String?>(
          initialValue: category,
          decoration: const InputDecoration(labelText: 'Use extra ads in'),
          items: [const DropdownMenuItem<String?>(value: null, child: Text('Any category')), for (final c in cats) DropdownMenuItem<String?>(value: c['_id'], child: Text(c['name']))],
          onChanged: (v) => setState(() => category = v),
        ),
        const SizedBox(height: 16),
      ],
      for (final p in list) PackageTile(pkg: p, gst: gst, busy: busy == p['_id'], onBuy: () => _buy(p)),
      const SizedBox(height: 4),
      const Row(mainAxisAlignment: MainAxisAlignment.center, children: [Icon(Icons.verified_user_outlined, size: 16, color: AppColors.green), SizedBox(width: 6), Text('Secure payments · UPI, cards, net banking', style: TextStyle(fontSize: 12, color: AppColors.muted))]),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      initialIndex: widget.initialTab,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Premium packages'),
          bottom: const TabBar(labelColor: AppColors.brand, indicatorColor: AppColors.brand, labelStyle: TextStyle(fontWeight: FontWeight.w800), tabs: [Tab(text: 'PROMOTE AD'), Tab(text: 'POST MORE ADS')]),
        ),
        body: TabBarView(children: [_list(false), _list(true)]),
      ),
    );
  }
}

/// Promote one specific ad (Featured / Boost / Bundle)
class SellFasterScreen extends StatefulWidget {
  final Map ad;
  const SellFasterScreen({super.key, required this.ad});
  @override
  State<SellFasterScreen> createState() => _SellFasterScreenState();
}

class _SellFasterScreenState extends State<SellFasterScreen> {
  List? pkgs;
  int gst = 18;
  String? busy;

  @override
  void initState() {
    super.initState();
    final cat = widget.ad['category'] is Map ? widget.ad['category']['_id'] : widget.ad['category'];
    api.get('/packages', {'type': 'featured,boost,bundle', 'category': ?cat}).then((d) {
      if (mounted) setState(() { pkgs = d['packages'] as List; gst = (d['gstPercent'] as num?)?.toInt() ?? 18; });
    }).catchError((_) {
      if (mounted) setState(() => pkgs = []);
    });
  }

  @override
  Widget build(BuildContext context) {
    final a = widget.ad;
    return Scaffold(
      appBar: AppBar(title: const Text('Sell faster')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(12),
            child: Row(children: [
              ClipRRect(borderRadius: BorderRadius.circular(10), child: NetImg((a['images'] as List? ?? []).isEmpty ? null : a['images'][0], width: 72, height: 60)),
              const SizedBox(width: 12),
              Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(a['title'] ?? '', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w700)),
                Text(price(a['price']), style: const TextStyle(fontWeight: FontWeight.w900)),
                if (a['isFeatured'] == true && a['featuredUntil'] != null) Text('Featured till ${dateText(a['featuredUntil'])}', style: const TextStyle(fontSize: 12, color: AppColors.accent, fontWeight: FontWeight.w700)),
              ])),
            ]),
          ),
        ),
        const SizedBox(height: 16),
        const Text('Featured ads get up to 10x more buyers', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: AppColors.ink)),
        const SizedBox(height: 12),
        if (pkgs == null) const Center(child: Padding(padding: EdgeInsets.all(30), child: CircularProgressIndicator())),
        for (final p in pkgs ?? [])
          PackageTile(
            pkg: p,
            gst: gst,
            busy: busy == p['_id'],
            onBuy: () async {
              setState(() => busy = p['_id']);
              final order = await buyPackage(context, p, adId: a['_id']);
              if (!context.mounted) return;
              setState(() => busy = null);
              if (order != null) {
                toast(context, 'Payment successful! Your ad is promoted.');
                Navigator.pop(context, true);
              }
            },
          ),
      ]),
    );
  }
}

const _orderColors = {'paid': Color(0xFF16A34A), 'created': Color(0xFFD97706), 'failed': Color(0xFFDC2626), 'refunded': Color(0xFF7C3AED), 'cancelled': AppColors.muted};
const _orderLabels = {'paid': 'Paid', 'created': 'Payment pending', 'failed': 'Failed', 'refunded': 'Refunded', 'cancelled': 'Cancelled'};

class OrdersScreen extends StatefulWidget {
  const OrdersScreen({super.key});
  @override
  State<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends State<OrdersScreen> {
  List? orders;
  List credits = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final r = await Future.wait([api.get('/payments/orders'), api.get('/payments/entitlements')]);
      if (mounted) setState(() { orders = r[0]['orders'] as List; credits = r[1]['entitlements'] as List; });
    } catch (_) {
      if (mounted) setState(() => orders ??= []);
    }
  }

  @override
  Widget build(BuildContext context) {
    final left = credits.where((e) => (e['remaining'] as num) > 0 && DateTime.parse(e['expiresAt']).isAfter(DateTime.now())).fold<num>(0, (n, e) => n + (e['remaining'] as num));
    final spent = (orders ?? []).where((o) => o['status'] == 'paid').fold<num>(0, (n, o) => n + (o['total'] as num));
    return Scaffold(
      appBar: AppBar(title: const Text('Orders & Billing'), actions: [TextButton(onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PackagesScreen())), child: const Text('Buy'))]),
      body: orders == null
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: ListView(padding: const EdgeInsets.all(12), children: [
                Row(children: [
                  for (final s in [['Orders', '${orders!.length}'], ['Paid', price(spent)], ['Extra ads', '$left']])
                    Expanded(child: Card(child: Padding(padding: const EdgeInsets.all(12), child: Column(children: [Text(s[1], style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900)), Text(s[0], style: const TextStyle(fontSize: 12, color: AppColors.muted))])))),
                ]),
                const SizedBox(height: 12),
                if (orders!.isEmpty) const EmptyView(icon: Icons.receipt_long_outlined, title: 'No orders yet', text: 'Promote your ads to sell faster'),
                for (final o in orders!)
                  Card(
                    margin: const EdgeInsets.only(bottom: 8),
                    child: ListTile(
                      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => OrderDetailScreen(id: o['_id']))),
                      leading: const CircleAvatar(backgroundColor: Color(0xFFEEF4FF), child: Icon(Icons.receipt_long_outlined, color: AppColors.brand)),
                      title: Text(o['packageSnapshot']?['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text('#${o['orderNo']} · ${dateText(o['createdAt'])}', style: const TextStyle(fontSize: 12)),
                      trailing: Column(mainAxisAlignment: MainAxisAlignment.center, crossAxisAlignment: CrossAxisAlignment.end, children: [
                        Text(price(o['total']), style: const TextStyle(fontWeight: FontWeight.w900)),
                        Text(_orderLabels[o['status']] ?? '', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w700, color: _orderColors[o['status']])),
                      ]),
                    ),
                  ),
                if (credits.isNotEmpty) ...[
                  const Padding(padding: EdgeInsets.fromLTRB(4, 16, 4, 8), child: Text('Ad credits', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800))),
                  for (final e in credits)
                    Card(
                      margin: const EdgeInsets.only(bottom: 8),
                      child: ListTile(
                        title: Text(e['name'] ?? ''),
                        subtitle: Text('${(e['categories'] as List? ?? []).isEmpty ? 'Any category' : (e['categories'] as List).map((c) => c['name']).join(', ')} · expires ${dateText(e['expiresAt'])}', style: const TextStyle(fontSize: 12)),
                        trailing: Text('${e['remaining']}/${e['total']}', style: const TextStyle(fontWeight: FontWeight.w900)),
                      ),
                    ),
                ],
              ]),
            ),
    );
  }
}

class OrderDetailScreen extends StatefulWidget {
  final String id;
  const OrderDetailScreen({super.key, required this.id});
  @override
  State<OrderDetailScreen> createState() => _OrderDetailScreenState();
}

class _OrderDetailScreenState extends State<OrderDetailScreen> {
  Map? data;
  @override
  void initState() {
    super.initState();
    api.get('/payments/orders/${widget.id}').then((d) { if (mounted) setState(() => data = d); }).catchError((e) {
      if (mounted) { toast(context, e.toString(), error: true); Navigator.pop(context); }
    });
  }

  @override
  Widget build(BuildContext context) {
    if (data == null) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    final o = data!['order'] as Map;
    final s = data!['settings'] as Map? ?? {};
    Widget row(String k, String v, {bool bold = false}) => Padding(padding: const EdgeInsets.symmetric(vertical: 6), child: Row(children: [Expanded(child: Text(k, style: TextStyle(color: bold ? AppColors.ink : AppColors.muted, fontWeight: bold ? FontWeight.w900 : FontWeight.normal))), Text(v, style: TextStyle(fontWeight: bold ? FontWeight.w900 : FontWeight.w600, fontSize: bold ? 17 : 14))]));
    return Scaffold(
      appBar: AppBar(title: Text(o['status'] == 'paid' ? 'Tax invoice' : 'Order')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        if (o['status'] == 'paid')
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(color: const Color(0xFFF0FDF4), borderRadius: BorderRadius.circular(14)),
            child: const Row(children: [Icon(Icons.check_circle, color: Color(0xFF16A34A), size: 30), SizedBox(width: 12), Expanded(child: Text('Payment successful. Your package is active.', style: TextStyle(fontWeight: FontWeight.w700, color: Color(0xFF166534))))]),
          ),
        const SizedBox(height: 12),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              const Logo(size: 20),
              Text('${s['businessName'] ?? 'BuySellAdda'}${(s['gstin'] ?? '').toString().isNotEmpty ? ' · GSTIN ${s['gstin']}' : ''}', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
              const Divider(height: 28),
              row('Order no.', '#${o['orderNo']}'),
              row('Date', dateText(o['paidAt'] ?? o['createdAt'])),
              row('Status', _orderLabels[o['status']] ?? ''),
              row('Payment', o['gateway'] == 'test' ? 'Test mode' : o['gateway'].toString()),
              if ((o['paymentId'] ?? '').toString().isNotEmpty) row('Reference', o['paymentId']),
              const Divider(height: 28),
              Text(o['packageSnapshot']?['name'] ?? '', style: const TextStyle(fontWeight: FontWeight.w800)),
              if (o['ad'] is Map) Text('Ad: ${o['ad']['title']}', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
              const SizedBox(height: 8),
              row('Price', price(o['amount'])),
              row('GST (${s['gstPercent'] ?? 18}%)', price(o['tax'])),
              const Divider(),
              row('Total', price(o['total']), bold: true),
            ]),
          ),
        ),
      ]),
    );
  }
}
