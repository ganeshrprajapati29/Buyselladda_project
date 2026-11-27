import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../core/api.dart';
import '../core/format.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../widgets/ad_card.dart';
import '../widgets/common.dart';
import '../widgets/sheets.dart';
import 'login_screen.dart';

class ProfileScreen extends StatefulWidget {
  final String id;
  const ProfileScreen({super.key, required this.id});
  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  Map? user;
  List ads = [];
  String? error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final d = await api.get('/users/${widget.id}');
      setState(() {
        user = d['user'];
        ads = d['ads'] as List;
      });
    } catch (e) {
      setState(() => error = e.toString());
    }
  }

  Future<void> _follow() async {
    final auth = context.read<AuthProvider>();
    if (!auth.loggedIn) return LoginScreen.open(context);
    try {
      final d = await api.post('/users/${widget.id}/follow');
      setState(() {
        user!['isFollowing'] = d['following'];
        user!['followers'] = (user!['followers'] as num) + (d['following'] == true ? 1 : -1);
      });
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    if (error != null) return Scaffold(appBar: AppBar(), body: EmptyView(icon: Icons.person_off_outlined, title: 'User not found', text: error));
    if (user == null) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    final u = user!;
    final isMe = auth.id == widget.id;
    Widget stat(String n, String l) => Column(children: [Text(n, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900)), Text(l, style: const TextStyle(color: AppColors.muted, fontSize: 12))]);

    return Scaffold(
      appBar: AppBar(
        actions: [
          if (!isMe)
            IconButton(icon: const Icon(Icons.flag_outlined), onPressed: () => auth.loggedIn ? showReportSheet(context, userId: widget.id) : LoginScreen.open(context)),
        ],
      ),
      body: CustomScrollView(slivers: [
        SliverToBoxAdapter(
          child: Container(
            color: Colors.white,
            padding: const EdgeInsets.all(20),
            child: Column(children: [
              Avatar(u, size: 96),
              const SizedBox(height: 12),
              Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                Flexible(child: Text(u['name'], style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900))),
                if (u['isVerified'] == true) const Padding(padding: EdgeInsets.only(left: 4), child: Icon(Icons.verified, color: AppColors.brandLight)),
              ]),
              Text('Member since ${dateText(u['createdAt'])}', style: const TextStyle(color: AppColors.muted)),
              Text(u['online'] == true ? '● Online' : 'Last seen ${timeAgo(u['lastSeen'])}', style: TextStyle(fontSize: 12, color: u['online'] == true ? const Color(0xFF16A34A) : AppColors.muted)),
              if ((u['about'] ?? '').toString().isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text(u['about'], textAlign: TextAlign.center)),
              const SizedBox(height: 14),
              Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [stat('${u['followers']}', 'Followers'), stat('${u['following']}', 'Following'), stat('${ads.length}', 'Ads')]),
              if (!isMe) ...[
                const SizedBox(height: 14),
                u['isFollowing'] == true
                    ? OutlinedButton(onPressed: _follow, child: const Text('Unfollow'))
                    : ElevatedButton(onPressed: _follow, child: const Text('Follow')),
              ],
            ]),
          ),
        ),
        const SliverToBoxAdapter(child: Padding(padding: EdgeInsets.fromLTRB(16, 16, 16, 10), child: Text('Published ads', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)))),
        if (ads.isEmpty)
          const SliverToBoxAdapter(child: EmptyView(icon: Icons.inventory_2_outlined, title: 'No ads yet'))
        else
          SliverPadding(
            padding: const EdgeInsets.fromLTRB(12, 0, 12, 20),
            sliver: SliverGrid(delegate: SliverChildBuilderDelegate((_, i) => AdCard(ad: ads[i]), childCount: ads.length), gridDelegate: adGridDelegate),
          ),
      ]),
    );
  }
}
