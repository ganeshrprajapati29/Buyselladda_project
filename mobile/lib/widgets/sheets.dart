import 'package:material_ui/material_ui.dart';
import '../core/api.dart';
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
