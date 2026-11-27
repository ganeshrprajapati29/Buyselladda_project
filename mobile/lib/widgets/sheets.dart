import 'package:material_ui/material_ui.dart';
import '../core/api.dart';
import '../core/format.dart';
import '../core/theme.dart';
import 'common.dart';

const _reasons = {
  'fraud': 'Fraud / Scam',
  'offensive': 'Offensive content',
  'duplicate': 'Duplicate ad',
  'wrong_category': 'Wrong category',
  'sold': 'Product already sold',
  'other': 'Other',
};

Future<void> showReportSheet(BuildContext context, {String? adId, String? userId}) {
  String? reason;
  final comment = TextEditingController();
  bool busy = false;
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, set) => Padding(
        padding: EdgeInsets.fromLTRB(16, 16, 16, 16 + MediaQuery.of(ctx).viewInsets.bottom),
        child: SingleChildScrollView(
          child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
            const Text('Report', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            RadioGroup<String>(
              groupValue: reason,
              onChanged: (v) => set(() => reason = v),
              child: Column(children: [
                for (final e in _reasons.entries) RadioListTile<String>(value: e.key, title: Text(e.value), contentPadding: EdgeInsets.zero),
              ]),
            ),
            TextField(controller: comment, maxLines: 3, maxLength: 500, decoration: const InputDecoration(hintText: 'Comment (optional)')),
            const SizedBox(height: 8),
            ElevatedButton(
              onPressed: reason == null || busy
                  ? null
                  : () async {
                      set(() => busy = true);
                      try {
                        final d = await api.post('/reports', {'adId': adId, 'userId': userId, 'reason': reason, 'comment': comment.text});
                        if (ctx.mounted) {
                          Navigator.pop(ctx);
                          toast(context, d['message'] ?? 'Reported');
                        }
                      } catch (e) {
                        if (ctx.mounted) toast(ctx, e.toString(), error: true);
                        set(() => busy = false);
                      }
                    },
              child: const Text('Send report'),
            ),
          ]),
        ),
      ),
    ),
  );
}

/// Returns true when the ad was featured
Future<bool?> showBoostSheet(BuildContext context, String adId) {
  return showModalBottomSheet<bool>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.white,
    shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
    builder: (_) => _BoostSheet(adId: adId),
  );
}

class _BoostSheet extends StatefulWidget {
  final String adId;
  const _BoostSheet({required this.adId});
  @override
  State<_BoostSheet> createState() => _BoostSheetState();
}

class _BoostSheetState extends State<_BoostSheet> {
  List? pkgs;
  String? sel;
  bool busy = false;

  @override
  void initState() {
    super.initState();
    api.get('/packages').then((d) {
      if (!mounted) return;
      setState(() {
        pkgs = d['packages'] as List;
        if (pkgs!.isNotEmpty) sel = pkgs!.first['_id'];
      });
    }).catchError((e) {
      if (mounted) setState(() => pkgs = []);
    });
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(mainAxisSize: MainAxisSize.min, crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          const Text('Sell faster with Featured', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          const SizedBox(height: 6),
          const Text('Featured ads appear at the top of search results and get up to 10x more buyers.', style: TextStyle(color: AppColors.muted)),
          const SizedBox(height: 14),
          if (pkgs == null) const Center(child: Padding(padding: EdgeInsets.all(20), child: CircularProgressIndicator())),
          for (final p in pkgs ?? [])
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: InkWell(
                onTap: () => setState(() => sel = p['_id']),
                borderRadius: BorderRadius.circular(12),
                child: Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: sel == p['_id'] ? AppColors.brand : AppColors.border, width: 2),
                    color: sel == p['_id'] ? AppColors.brand.withValues(alpha: 0.05) : null,
                  ),
                  child: Row(children: [
                    Icon(sel == p['_id'] ? Icons.check_circle : Icons.radio_button_unchecked, color: AppColors.brand),
                    const SizedBox(width: 10),
                    Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(p['name'], style: const TextStyle(fontWeight: FontWeight.w800)),
                      Text(p['description'] ?? '', style: const TextStyle(fontSize: 12, color: AppColors.muted)),
                    ])),
                    Text(price(p['price']), style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w900)),
                  ]),
                ),
              ),
            ),
          const SizedBox(height: 6),
          ElevatedButton(
            style: ElevatedButton.styleFrom(backgroundColor: AppColors.accent),
            onPressed: sel == null || busy
                ? null
                : () async {
                    setState(() => busy = true);
                    try {
                      await api.post('/ads/${widget.adId}/boost', {'packageId': sel});
                      if (context.mounted) {
                        toast(context, 'Your ad is now featured!');
                        Navigator.pop(context, true);
                      }
                    } catch (e) {
                      if (context.mounted) toast(context, e.toString(), error: true);
                      if (mounted) setState(() => busy = false);
                    }
                  },
            child: const Text('Pay & feature my ad'),
          ),
        ]),
      ),
    );
  }
}
