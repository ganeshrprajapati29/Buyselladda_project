import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/config.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../widgets/common.dart';
import 'edit_profile_screen.dart';
import 'login_screen.dart';
import 'notifications_screen.dart';
import 'profile_screen.dart';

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
    void page(String slug) => launchUrl(Uri.parse('${Config.baseUrl}/page/$slug'), mode: LaunchMode.externalApplication);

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
          item(Icons.edit_outlined, 'Edit profile', () => Navigator.push(context, MaterialPageRoute(builder: (_) => const EditProfileScreen()))),
          item(
            Icons.notifications_none,
            'Notifications',
            () => Navigator.push(context, MaterialPageRoute(builder: (_) => const NotificationsScreen())),
            trailing: auth.unreadNotifs > 0 ? Badge(label: Text('${auth.unreadNotifs}'), backgroundColor: AppColors.accent) : null,
          ),
          const SizedBox(height: 10),
        ],
        item(Icons.help_outline, 'Help center', () => page('help')),
        item(Icons.shield_outlined, 'Safety tips', () => page('safety')),
        item(Icons.description_outlined, 'Terms & privacy', () => page('terms')),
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
        const Center(child: Text('BuySellAdda v1.0.0 · Har Deal, Ek Nayi Shuruaat', style: TextStyle(color: AppColors.muted, fontSize: 12))),
        const SizedBox(height: 90),
      ]),
    );
  }
}
