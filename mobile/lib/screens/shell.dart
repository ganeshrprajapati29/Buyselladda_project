import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import 'account_screen.dart';
import 'chat_list_screen.dart';
import 'home_screen.dart';
import 'login_screen.dart';
import 'my_ads_screen.dart';
import 'post_ad_screen.dart';

class Shell extends StatefulWidget {
  const Shell({super.key});
  @override
  State<Shell> createState() => _ShellState();
}

class _ShellState extends State<Shell> {
  int _i = 0;

  void _sell() {
    final auth = context.read<AuthProvider>();
    if (!auth.loggedIn) {
      LoginScreen.open(context);
      return;
    }
    Navigator.push(context, MaterialPageRoute(builder: (_) => const CategoryPickScreen()));
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final pages = [
      const HomeScreen(),
      auth.loggedIn ? const ChatListScreen() : const LoginRequired(title: 'Chats'),
      const SizedBox.shrink(),
      auth.loggedIn ? const MyAdsScreen() : const LoginRequired(title: 'My Ads'),
      const AccountScreen(),
    ];

    Widget badge(Widget icon, int n) => n > 0 ? Badge(label: Text(n > 99 ? '99+' : '$n'), backgroundColor: AppColors.accent, child: icon) : icon;

    return Scaffold(
      body: IndexedStack(index: _i, children: pages),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerDocked,
      floatingActionButton: GestureDetector(
        onTap: _sell,
        child: Container(
          width: 64,
          height: 64,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: Colors.white,
            border: Border.all(color: AppColors.accent, width: 5),
            boxShadow: const [BoxShadow(color: Colors.black26, blurRadius: 8, offset: Offset(0, 3))],
          ),
          child: const Icon(Icons.add, color: AppColors.brand, size: 32, weight: 800),
        ),
      ),
      bottomNavigationBar: BottomAppBar(
        color: Colors.white,
        elevation: 8,
        height: 66,
        padding: EdgeInsets.zero,
        shape: const CircularNotchedRectangle(),
        notchMargin: 6,
        child: Row(children: [
          _tab(0, Icons.home_outlined, Icons.home, 'HOME'),
          _tab(1, Icons.chat_bubble_outline, Icons.chat_bubble, 'CHATS', badgeN: auth.unreadChats, badge: badge),
          Expanded(child: GestureDetector(onTap: _sell, behavior: HitTestBehavior.opaque, child: const Padding(padding: EdgeInsets.only(top: 34), child: Text('SELL', textAlign: TextAlign.center, style: TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: AppColors.brand))))),
          _tab(3, Icons.favorite_border, Icons.favorite, 'MY ADS'),
          _tab(4, Icons.person_outline, Icons.person, 'ACCOUNT', badgeN: auth.unreadNotifs, badge: badge),
        ]),
      ),
    );
  }

  Widget _tab(int i, IconData icon, IconData active, String label, {int badgeN = 0, Widget Function(Widget, int)? badge}) {
    final sel = _i == i;
    final ic = Icon(sel ? active : icon, color: sel ? AppColors.brand : AppColors.muted);
    return Expanded(
      child: InkWell(
        onTap: () => setState(() => _i = i),
        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          badge != null ? badge(ic, badgeN) : ic,
          const SizedBox(height: 3),
          Text(label, style: TextStyle(fontSize: 11, fontWeight: sel ? FontWeight.w800 : FontWeight.w600, color: sel ? AppColors.brand : AppColors.muted)),
        ]),
      ),
    );
  }
}

class LoginRequired extends StatelessWidget {
  final String title;
  const LoginRequired({super.key, required this.title});
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(title)),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            const Icon(Icons.lock_outline, size: 64, color: AppColors.brand),
            const SizedBox(height: 16),
            const Text('Please login to continue', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
            const SizedBox(height: 6),
            const Text('Login to chat with sellers, manage your ads and favourites.', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted)),
            const SizedBox(height: 24),
            ElevatedButton(onPressed: () => LoginScreen.open(context), child: const Text('Login')),
          ]),
        ),
      ),
    );
  }
}
