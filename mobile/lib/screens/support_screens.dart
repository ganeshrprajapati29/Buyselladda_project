import 'package:material_ui/material_ui.dart';
import '../core/api.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../widgets/common.dart';
import 'listing_screen.dart';

const _statusColor = {'open': Color(0xFF2563EB), 'pending': Color(0xFFD97706), 'resolved': Color(0xFF16A34A), 'closed': AppColors.muted};
const _statusLabel = {'open': 'Open', 'pending': 'Replied', 'resolved': 'Resolved', 'closed': 'Closed'};

class HelpScreen extends StatefulWidget {
  const HelpScreen({super.key});
  @override
  State<HelpScreen> createState() => _HelpScreenState();
}

class _HelpScreenState extends State<HelpScreen> {
  List? faqs;
  String q = '';
  @override
  void initState() {
    super.initState();
    api.get('/faqs').then((d) { if (mounted) setState(() => faqs = d['faqs'] as List); }).catchError((_) { if (mounted) setState(() => faqs = []); });
  }

  @override
  Widget build(BuildContext context) {
    final list = (faqs ?? []).where((f) => q.isEmpty || '${f['question']} ${f['answer']}'.toLowerCase().contains(q.toLowerCase())).toList();
    final groups = <String, List>{};
    for (final f in list) { groups.putIfAbsent(f['group'] ?? 'General', () => []).add(f); }
    return Scaffold(
      appBar: AppBar(title: const Text('Help center')),
      body: faqs == null
          ? const Center(child: CircularProgressIndicator())
          : ListView(padding: const EdgeInsets.all(16), children: [
              Container(
                padding: const EdgeInsets.all(18),
                decoration: BoxDecoration(gradient: const LinearGradient(colors: [AppColors.brandDark, AppColors.brand]), borderRadius: BorderRadius.circular(16)),
                child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                  const Text('How can we help?', style: TextStyle(color: Colors.white, fontSize: 20, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 10),
                  TextField(onChanged: (v) => setState(() => q = v), decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Search questions')),
                ]),
              ),
              for (final g in groups.entries) ...[
                Padding(padding: const EdgeInsets.fromLTRB(4, 18, 4, 8), child: Text(g.key, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800))),
                Card(child: Column(children: [
                  for (final f in g.value) ExpansionTile(shape: const Border(), title: Text(f['question'], style: const TextStyle(fontWeight: FontWeight.w600, fontSize: 14)), childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 14), children: [Text(f['answer'], style: const TextStyle(color: Color(0xFF475569), height: 1.4))]),
                ])),
              ],
              const SizedBox(height: 18),
              Card(child: ListTile(
                leading: const Icon(Icons.support_agent, color: AppColors.brand, size: 32),
                title: const Text('Still need help?', style: TextStyle(fontWeight: FontWeight.w800)),
                subtitle: const Text('Raise a ticket and our team will reply'),
                trailing: const Icon(Icons.chevron_right),
                onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const SupportListScreen())),
              )),
            ]),
    );
  }
}

class SupportListScreen extends StatefulWidget {
  const SupportListScreen({super.key});
  @override
  State<SupportListScreen> createState() => _SupportListScreenState();
}

class _SupportListScreenState extends State<SupportListScreen> {
  List? items;
  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final d = await api.get('/tickets');
      if (mounted) setState(() => items = d['tickets'] as List);
    } catch (_) {
      if (mounted) setState(() => items ??= []);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Help & Support')),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.brand,
        foregroundColor: Colors.white,
        onPressed: () async {
          final created = await Navigator.push(context, MaterialPageRoute(builder: (_) => const NewTicketScreen()));
          if (created == true) _load();
        },
        icon: const Icon(Icons.add),
        label: const Text('New ticket'),
      ),
      body: items == null
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: items!.isEmpty
                  ? ListView(children: const [EmptyView(icon: Icons.support_agent, title: 'No tickets yet', text: 'Facing a problem with your account, ads or payments? Raise a ticket.')])
                  : ListView.separated(
                      padding: const EdgeInsets.all(12),
                      itemCount: items!.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 8),
                      itemBuilder: (_, i) {
                        final t = items![i];
                        return Card(child: ListTile(
                          title: Text(t['subject'], style: const TextStyle(fontWeight: FontWeight.w700)),
                          subtitle: Text('#${t['ticketNo']} · ${t['category']} · ${timeAgo(t['updatedAt'])}', style: const TextStyle(fontSize: 12)),
                          trailing: Text(_statusLabel[t['status']] ?? '', style: TextStyle(color: _statusColor[t['status']], fontWeight: FontWeight.w800, fontSize: 12)),
                          onTap: () async { await Navigator.push(context, MaterialPageRoute(builder: (_) => TicketScreen(id: t['_id']))); _load(); },
                        ));
                      },
                    ),
            ),
    );
  }
}

class NewTicketScreen extends StatefulWidget {
  const NewTicketScreen({super.key});
  @override
  State<NewTicketScreen> createState() => _NewTicketScreenState();
}

class _NewTicketScreenState extends State<NewTicketScreen> {
  final subject = TextEditingController();
  final message = TextEditingController();
  String category = 'ads';
  bool busy = false;

  @override
  void dispose() {
    subject.dispose();
    message.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() => busy = true);
    try {
      await api.post('/tickets', {'subject': subject.text.trim(), 'category': category, 'message': message.text.trim()});
      if (!mounted) return;
      toast(context, 'Ticket created. We will reply soon.');
      Navigator.pop(context, true);
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => busy = false);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Raise a ticket')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        DropdownButtonFormField<String>(
          initialValue: category,
          decoration: const InputDecoration(labelText: 'Topic'),
          items: const [DropdownMenuItem(value: 'ads', child: Text('My ads')), DropdownMenuItem(value: 'payments', child: Text('Payments & packages')), DropdownMenuItem(value: 'account', child: Text('Account & login')), DropdownMenuItem(value: 'safety', child: Text('Safety / fraud')), DropdownMenuItem(value: 'other', child: Text('Something else'))],
          onChanged: (v) => setState(() => category = v ?? 'other'),
        ),
        const SizedBox(height: 12),
        TextField(controller: subject, maxLength: 150, decoration: const InputDecoration(labelText: 'Subject')),
        const SizedBox(height: 4),
        TextField(controller: message, maxLines: 6, decoration: const InputDecoration(labelText: 'Describe the issue', alignLabelWithHint: true, hintText: 'Include order number or ad title if relevant')),
        const SizedBox(height: 16),
        ElevatedButton(onPressed: busy ? null : _submit, child: busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white)) : const Text('Submit ticket')),
      ]),
    );
  }
}

class TicketScreen extends StatefulWidget {
  final String id;
  const TicketScreen({super.key, required this.id});
  @override
  State<TicketScreen> createState() => _TicketScreenState();
}

class _TicketScreenState extends State<TicketScreen> {
  Map? t;
  final msg = TextEditingController();
  bool busy = false;

  @override
  void initState() {
    super.initState();
    api.get('/tickets/${widget.id}').then((d) { if (mounted) setState(() => t = d['ticket']); }).catchError((e) { if (mounted) Navigator.pop(context); });
  }

  @override
  void dispose() {
    msg.dispose();
    super.dispose();
  }

  Future<void> _reply() async {
    if (msg.text.trim().isEmpty) return;
    setState(() => busy = true);
    try {
      final d = await api.post('/tickets/${widget.id}/reply', {'message': msg.text.trim()});
      msg.clear();
      if (mounted) setState(() => t = d['ticket']);
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => busy = false);
  }

  @override
  Widget build(BuildContext context) {
    if (t == null) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    final msgs = t!['messages'] as List;
    return Scaffold(
      appBar: AppBar(title: Text('#${t!['ticketNo']}')),
      body: Column(children: [
        Container(
          width: double.infinity,
          color: Colors.white,
          padding: const EdgeInsets.all(14),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text(t!['subject'], style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
            Text(_statusLabel[t!['status']] ?? '', style: TextStyle(color: _statusColor[t!['status']], fontWeight: FontWeight.w700)),
          ]),
        ),
        Expanded(
          child: ListView.builder(
            padding: const EdgeInsets.all(12),
            itemCount: msgs.length,
            itemBuilder: (_, i) {
              final m = msgs[i];
              final mine = m['from'] == 'user';
              return Align(
                alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
                child: Container(
                  constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.8),
                  margin: const EdgeInsets.symmetric(vertical: 4),
                  padding: const EdgeInsets.all(12),
                  decoration: BoxDecoration(color: mine ? AppColors.brand : Colors.white, borderRadius: BorderRadius.circular(14), border: mine ? null : Border.all(color: AppColors.border)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    if (!mine) const Text('BuySellAdda Support', style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: AppColors.brand)),
                    Text(m['text'], style: TextStyle(color: mine ? Colors.white : Colors.black87)),
                    const SizedBox(height: 2),
                    Text(timeAgo(m['at']), style: TextStyle(fontSize: 10, color: mine ? Colors.white70 : AppColors.muted)),
                  ]),
                ),
              );
            },
          ),
        ),
        if (t!['status'] != 'closed')
          SafeArea(
            top: false,
            child: Padding(
              padding: const EdgeInsets.all(8),
              child: Row(children: [
                Expanded(child: TextField(controller: msg, minLines: 1, maxLines: 4, decoration: const InputDecoration(hintText: 'Write a reply'))),
                const SizedBox(width: 8),
                IconButton.filled(onPressed: busy ? null : _reply, icon: const Icon(Icons.send)),
              ]),
            ),
          ),
      ]),
    );
  }
}

class SavedSearchesScreen extends StatefulWidget {
  const SavedSearchesScreen({super.key});
  @override
  State<SavedSearchesScreen> createState() => _SavedSearchesScreenState();
}

class _SavedSearchesScreenState extends State<SavedSearchesScreen> {
  List? items;
  @override
  void initState() {
    super.initState();
    api.get('/saved-searches').then((d) { if (mounted) setState(() => items = d['searches'] as List); }).catchError((_) { if (mounted) setState(() => items = []); });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Saved searches')),
      body: items == null
          ? const Center(child: CircularProgressIndicator())
          : items!.isEmpty
              ? const EmptyView(icon: Icons.bookmark_border, title: 'No saved searches', text: 'Tap the bookmark on a results page to save a search')
              : ListView.separated(
                  padding: const EdgeInsets.all(12),
                  itemCount: items!.length,
                  separatorBuilder: (_, _) => const SizedBox(height: 8),
                  itemBuilder: (_, i) {
                    final s = items![i];
                    final params = Map<String, dynamic>.from(s['params'] as Map? ?? {});
                    return Card(child: ListTile(
                      leading: const Icon(Icons.bookmark, color: AppColors.brand),
                      title: Text(s['label'], style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(params.entries.map((e) => '${e.key.replaceAll('attr_', '')}: ${e.value}').join(' · '), maxLines: 1, overflow: TextOverflow.ellipsis),
                      onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ListingScreen(category: params['category'], title: s['label'], initialQuery: params['q'], initialFilters: Map<String, String>.from(params.map((k, v) => MapEntry(k, v.toString()))..remove('category')..remove('q')..remove('city'))))),
                      trailing: IconButton(
                        icon: const Icon(Icons.delete_outline),
                        onPressed: () async {
                          try { await api.delete('/saved-searches/${s['_id']}'); setState(() => items!.removeAt(i)); } catch (e) { if (context.mounted) toast(context, e.toString(), error: true); }
                        },
                      ),
                    ));
                  },
                ),
    );
  }
}

class CmsPageScreen extends StatefulWidget {
  final String slug;
  const CmsPageScreen({super.key, required this.slug});
  @override
  State<CmsPageScreen> createState() => _CmsPageScreenState();
}

class _CmsPageScreenState extends State<CmsPageScreen> {
  Map? page;
  String? error;
  @override
  void initState() {
    super.initState();
    api.get('/pages/${widget.slug}').then((d) { if (mounted) setState(() => page = d['page']); }).catchError((e) { if (mounted) setState(() => error = e.toString()); });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(page?['title'] ?? '')),
      body: error != null
          ? EmptyView(icon: Icons.article_outlined, title: 'Page not found', text: error)
          : page == null
              ? const Center(child: CircularProgressIndicator())
              : ListView(padding: const EdgeInsets.all(20), children: [
                  for (final para in page!['content'].toString().split(RegExp(r'\n\s*\n')))
                    Padding(padding: const EdgeInsets.only(bottom: 14), child: Text(para, style: const TextStyle(height: 1.5, fontSize: 15, color: Color(0xFF334155)))),
                ]),
    );
  }
}

class BlockedUsersScreen extends StatefulWidget {
  const BlockedUsersScreen({super.key});
  @override
  State<BlockedUsersScreen> createState() => _BlockedUsersScreenState();
}

class _BlockedUsersScreenState extends State<BlockedUsersScreen> {
  List? users;
  @override
  void initState() {
    super.initState();
    api.get('/users/me/blocked').then((d) { if (mounted) setState(() => users = d['users'] as List); }).catchError((_) { if (mounted) setState(() => users = []); });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Blocked users')),
      body: users == null
          ? const Center(child: CircularProgressIndicator())
          : users!.isEmpty
              ? const EmptyView(icon: Icons.block, title: "You haven't blocked anyone")
              : ListView(children: [
                  for (var i = 0; i < users!.length; i++)
                    ListTile(
                      tileColor: Colors.white,
                      leading: Avatar(users![i], size: 40),
                      title: Text(users![i]['name']),
                      trailing: OutlinedButton(
                        style: OutlinedButton.styleFrom(minimumSize: const Size(90, 36)),
                        onPressed: () async {
                          try { await api.post('/users/${users![i]['_id']}/block'); setState(() => users!.removeAt(i)); } catch (e) { if (context.mounted) toast(context, e.toString(), error: true); }
                        },
                        child: const Text('Unblock'),
                      ),
                    ),
                ]),
    );
  }
}
