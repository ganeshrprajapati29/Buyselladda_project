import 'package:material_ui/material_ui.dart';
import 'package:url_launcher/url_launcher.dart';
import '../screens/ad_detail_screen.dart';
import '../screens/chat_screen.dart';
import '../screens/listing_screen.dart';
import '../screens/premium_screens.dart';
import '../screens/support_screens.dart';
import '../screens/post_ad_screen.dart';
import '../screens/notifications_screen.dart';

/// Opens an in-app route for website-style links (`/item/ID`, `/category/SLUG`, `/packages`) or an external URL.
Future<void> openLink(BuildContext context, String? link) async {
  final l = (link ?? '').trim();
  if (l.isEmpty) return;
  if (l.startsWith('http')) {
    await launchUrl(Uri.parse(l), mode: LaunchMode.externalApplication);
    return;
  }
  final uri = Uri.parse(l);
  final seg = uri.pathSegments;
  Widget? page;
  if (seg.length >= 2 && seg[0] == 'item') page = AdDetailScreen(id: seg[1]);
  if (seg.length >= 2 && seg[0] == 'category') page = ListingScreen(category: seg[1], title: seg[1].replaceAll('-', ' '));
  if (seg.length >= 2 && seg[0] == 'chat') page = ChatScreen(id: seg[1]);
  if (seg.length >= 2 && seg[0] == 'support') page = TicketScreen(id: seg[1]);
  if (seg.length >= 2 && seg[0] == 'orders') page = OrderDetailScreen(id: seg[1]);
  if (seg.length >= 2 && seg[0] == 'page') page = CmsPageScreen(slug: seg[1]);
  if (seg.isNotEmpty && seg[0] == 'ads') page = ListingScreen(initialQuery: uri.queryParameters['q'], title: uri.queryParameters['q']);
  if (l == '/packages') page = const PackagesScreen();
  if (l == '/orders') page = const OrdersScreen();
  if (l == '/help') page = const HelpScreen();
  if (l == '/post') page = const CategoryPickScreen();
  if (l == '/notifications') page = const NotificationsScreen();
  if (page != null && context.mounted) await Navigator.push(context, MaterialPageRoute(builder: (_) => page!));
}
