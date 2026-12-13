import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../core/api.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../widgets/common.dart';
import 'ad_detail_screen.dart';
import 'chat_screen.dart';
import 'premium_screens.dart';
import 'support_screens.dart';
import 'my_ads_screen.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});
  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  List? items;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final d = await api.get('/notifications');
      setState(() => items = d['notifications'] as List);
      if ((d['unread'] as num) > 0) {
        await api.patch('/notifications/read-all');
        if (mounted) context.read<AuthProvider>().refreshCounts();
      }
    } catch (_) {
      if (mounted) setState(() => items ??= []);
    }
  }

  void _open(String link) {
    final item = RegExp(r'^/item/(\w+)').firstMatch(link);
    final chat = RegExp(r'^/chat/(\w+)').firstMatch(link);
    if (item != null) Navigator.push(context, MaterialPageRoute(builder: (_) => AdDetailScreen(id: item.group(1)!)));
    if (chat != null) Navigator.push(context, MaterialPageRoute(builder: (_) => ChatScreen(id: chat.group(1)!)));
    final ticket = RegExp(r'^/support/(\w+)').firstMatch(link);
    if (ticket != null) Navigator.push(context, MaterialPageRoute(builder: (_) => TicketScreen(id: ticket.group(1)!)));
    if (link == '/orders') Navigator.push(context, MaterialPageRoute(builder: (_) => const OrdersScreen()));
    if (link == '/packages') Navigator.push(context, MaterialPageRoute(builder: (_) => const PackagesScreen()));
    if (link == '/my-ads') Navigator.push(context, MaterialPageRoute(builder: (_) => const Scaffold(body: MyAdsScreen())));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Notifications')),
      body: items == null
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: items!.isEmpty
                  ? ListView(children: const [EmptyView(icon: Icons.notifications_none, title: 'No notifications yet', text: 'Updates about your ads and chats will appear here')])
                  : ListView.separated(
                      itemCount: items!.length,
                      separatorBuilder: (_, _) => const Divider(height: 1),
                      itemBuilder: (_, i) {
                        final n = items![i];
                        return ListTile(
                          tileColor: n['isRead'] == true ? Colors.white : const Color(0xFFEEF3FF),
                          leading: CircleAvatar(backgroundColor: AppColors.brand.withValues(alpha: 0.1), child: const Icon(Icons.notifications, color: AppColors.brand)),
                          title: Text(n['title'], style: const TextStyle(fontWeight: FontWeight.w700)),
                          subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                            if ((n['body'] ?? '').toString().isNotEmpty) Text(n['body'], maxLines: 2, overflow: TextOverflow.ellipsis),
                            Text(timeAgo(n['createdAt']), style: const TextStyle(fontSize: 11)),
                          ]),
                          onTap: () => _open((n['link'] ?? '').toString()),
                        );
                      },
                    ),
            ),
    );
  }
}
