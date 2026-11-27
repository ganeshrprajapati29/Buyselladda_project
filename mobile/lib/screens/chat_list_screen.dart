import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../core/api.dart';
import '../core/format.dart';
import '../core/socket.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../widgets/common.dart';
import 'chat_screen.dart';

class ChatListScreen extends StatefulWidget {
  const ChatListScreen({super.key});
  @override
  State<ChatListScreen> createState() => _ChatListScreenState();
}

class _ChatListScreenState extends State<ChatListScreen> {
  List? convs;
  String box = '';
  StreamSubscription? _sub;

  @override
  void initState() {
    super.initState();
    _load();
    _sub = socket.events.listen((e) {
      if (e.key == 'message:new') _load();
    });
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final d = await api.get('/chats', box.isEmpty ? null : {'box': box});
      if (mounted) setState(() => convs = d['conversations'] as List);
    } catch (_) {
      if (mounted) setState(() => convs ??= []);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Chats')),
      body: Column(children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.fromLTRB(12, 0, 12, 10),
          child: Row(children: [
            for (final t in const {'': 'All', 'buying': 'Buying', 'selling': 'Selling'}.entries)
              Padding(
                padding: const EdgeInsets.only(right: 8),
                child: ChoiceChip(label: Text(t.value), selected: box == t.key, onSelected: (_) { setState(() => box = t.key); _load(); }),
              ),
          ]),
        ),
        Expanded(
          child: convs == null
              ? const Center(child: CircularProgressIndicator())
              : RefreshIndicator(
                  onRefresh: _load,
                  child: convs!.isEmpty
                      ? ListView(children: const [EmptyView(icon: Icons.chat_bubble_outline, title: 'No messages yet', text: 'Start a conversation by contacting a seller')])
                      : ListView.separated(
                          itemCount: convs!.length,
                          separatorBuilder: (_, _) => const Divider(height: 1),
                          itemBuilder: (_, i) {
                            final c = convs![i];
                            final ad = c['ad'] as Map?;
                            final unread = (c['unreadCount'] as num?)?.toInt() ?? 0;
                            return ListTile(
                              tileColor: Colors.white,
                              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
                              leading: SizedBox(
                                width: 56,
                                height: 56,
                                child: Stack(children: [
                                  ClipRRect(borderRadius: BorderRadius.circular(8), child: NetImg(ad == null || (ad['images'] as List).isEmpty ? null : ad['images'][0], width: 50, height: 50)),
                                  Positioned(right: 0, bottom: 0, child: Avatar(c['other'], size: 24)),
                                ]),
                              ),
                              title: Row(children: [
                                Expanded(child: Text(c['other']?['name'] ?? 'User', overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w800))),
                                Text(timeAgo(c['lastMessageAt']), style: const TextStyle(fontSize: 11, color: AppColors.muted)),
                              ]),
                              subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                                Text(ad?['title'] ?? 'Ad removed', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12)),
                                Row(children: [
                                  Expanded(
                                    child: Text(
                                      (c['lastMessage'] ?? '').toString().isEmpty ? 'Say hello 👋' : c['lastMessage'],
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                      style: TextStyle(fontWeight: unread > 0 ? FontWeight.w800 : FontWeight.normal, color: unread > 0 ? Colors.black : AppColors.muted),
                                    ),
                                  ),
                                  if (unread > 0) CircleAvatar(radius: 10, backgroundColor: AppColors.accent, child: Text('$unread', style: const TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800))),
                                ]),
                              ]),
                              onTap: () async {
                                await Navigator.push(context, MaterialPageRoute(builder: (_) => ChatScreen(id: c['_id'])));
                                _load();
                                if (context.mounted) context.read<AuthProvider>().refreshCounts();
                              },
                            );
                          },
                        ),
                ),
        ),
      ]),
    );
  }
}
