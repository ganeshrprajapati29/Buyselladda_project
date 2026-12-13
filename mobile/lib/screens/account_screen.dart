import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../widgets/common.dart';
import 'edit_profile_screen.dart';
import 'login_screen.dart';
import 'notifications_screen.dart';
import 'profile_screen.dart';
import 'premium_screens.dart';
import 'support_screens.dart';

class AccountScreen extends StatelessWidget {
  const AccountScreen({super.key});

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final u = auth.user;
    Widget item(IconData i, String t, VoidCallback onTap, {Widget? trailing}) => ListTile(
          tileColor: Colors.white,
          leading: Icon(i, color: AppColors.brand),
          title: Text(t, style: const TextStyle(fontWeight: FontWeight.w600)),
          trailing: trailing ?? const Icon(Icons.chevron_right),
          onTap: onTap,
        );
    void page(String slug) => Navigator.push(context, MaterialPageRoute(builder: (_) => CmsPageScreen(slug: slug)));

    return Scaffold(
      appBar: AppBar(title: const Text('Account')),
      body: ListView(children: [
        Container(
          color: Colors.white,
          padding: const EdgeInsets.all(20),
          child: u == null
              ? Column(children: [
                  const FullLogo(height: 100),
                  const SizedBox(height: 10),
                  const Text('Login to buy and sell, chat with sellers and manage your ads.', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted)),
                  const SizedBox(height: 16),
                  ElevatedButton(onPressed: () => LoginScreen.open(context), child: const Text('Login / Sign up')),
                ])
              : Row(children: [
                  Avatar(u, size: 70),
                  const SizedBox(width: 16),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(u['name'] ?? '', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.w900)),
                      Text(u['phone'] != null ? '+91 ${u['phone']}' : (u['email'] ?? ''), style: const TextStyle(color: AppColors.muted)),
                      const SizedBox(height: 4),
                      GestureDetector(
                        onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => ProfileScreen(id: auth.id))),
                        child: const Text('View public profile', style: TextStyle(color: AppColors.brandLight, fontWeight: FontWeight.w700, decoration: TextDecoration.underline)),
                      ),
                    ]),
                  ),
                ]),
        ),
        const SizedBox(height: 10),
        if (u != null) ...[
          Container(
            margin: const EdgeInsets.fromLTRB(12, 0, 12, 10),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(gradient: const LinearGradient(colors: [AppColors.ink, AppColors.brand]), borderRadius: BorderRadius.circular(16)),
            child: Row(children: [
              const Icon(Icons.workspace_premium, color: Color(0xFFFCD34D), size: 34),
              const SizedBox(width: 12),
              const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text('BuySellAdda Premium', style: TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 16)),
                Text('Sell up to 10x faster with Featured & Boost', style: TextStyle(color: Colors.white70, fontSize: 12)),
              ])),
              FilledButton(
                style: FilledButton.styleFrom(backgroundColor: AppColors.accent, minimumSize: const Size(70, 38)),
                onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const PackagesScreen())),
                child: const Text('View'),
              ),
            ]),
          ),
          item(Icons.receipt_long_outlined, 'Orders & Billing', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const OrdersScreen()))),
          item(Icons.bookmark_border, 'Saved searches', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const SavedSearchesScreen()))),
          item(Icons.edit_outlined, 'Edit profile', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const EditProfileScreen()))),
          item(
            Icons.notifications_none,
            'Notifications',
            () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsScreen())),
            trailing: auth.unreadNotifs > 0 ? Badge(label: Text('${auth.unreadNotifs}'), backgroundColor: AppColors.accent) : null,
          ),
          const SizedBox(height: 10),
        ],
        item(Icons.help_outline, 'Help center & FAQs', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const HelpScreen()))),
        if (u != null) item(Icons.support_agent, 'Help & Support tickets', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const SupportListScreen()))),
        if (u != null) item(Icons.block, 'Blocked users', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const BlockedUsersScreen()))),
        item(Icons.shield_outlined, 'Safety tips', () => page('safety')),
        item(Icons.description_outlined, 'Terms of use', () => page('terms')),
        item(Icons.privacy_tip_outlined, 'Privacy policy', () => page('privacy')),
        if (u != null) ...[
          const SizedBox(height: 10),
          ListTile(
            tileColor: Colors.white,
            leading: const Icon(Icons.logout, color: Colors.red),
            title: const Text('Logout', style: TextStyle(color: Colors.red, fontWeight: FontWeight.w700)),
            onTap: () async {
              final ok = await showDialog<bool>(
                context: context,
                builder: (c) => AlertDialog(
                  title: const Text('Logout?'),
                  actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancel')), TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Logout'))],
                ),
              );
              if (ok == true) auth.logout();
            },
          ),
        ],
        const SizedBox(height: 30),
        const Center(child: Text('BuySellAdda v1.1.0 · Har Deal, Ek Nayi Shuruaat', style: TextStyle(color: AppColors.muted, fontSize: 12))),
        const SizedBox(height: 90),
      ]),
    );
  }
}
