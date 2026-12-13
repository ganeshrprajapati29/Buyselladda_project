import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'core/push.dart';
import 'core/theme.dart';
import 'providers/app_provider.dart';
import 'providers/auth_provider.dart';
import 'screens/shell.dart';
import 'widgets/common.dart';
import 'widgets/festival.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  PushService.instance.initLocal();
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(statusBarColor: Colors.transparent, statusBarIconBrightness: Brightness.dark));
  runApp(
    MultiProvider(
      providers: [
        ChangeNotifierProvider(create: (_) => AuthProvider()..init()),
        ChangeNotifierProvider(create: (_) => AppProvider()..init()),
      ],
      child: const BuysellApp(),
    ),
  );
}

class BuysellApp extends StatelessWidget {
  const BuysellApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'BuySellAdda',
      debugShowCheckedModeBanner: false,
      theme: buildTheme(),
      navigatorKey: PushService.navKey,
      scaffoldMessengerKey: PushService.messengerKey,
      builder: (context, child) => Stack(children: [child!, const Positioned.fill(child: FestivalOverlay())]),
      home: const _Gate(),
    );
  }
}

/// Shows the admin-controlled splash (image, colour, duration) then the app
class _Gate extends StatefulWidget {
  const _Gate();
  @override
  State<_Gate> createState() => _GateState();
}

class _GateState extends State<_Gate> {
  bool minTimeDone = false;
  bool pushStarted = false;

  @override
  void initState() {
    super.initState();
    Future.delayed(const Duration(milliseconds: 900), () { if (mounted) setState(() => minTimeDone = true); });
  }

  @override
  Widget build(BuildContext context) {
    final auth = context.watch<AuthProvider>();
    final app = context.watch<AppProvider>();
    final branding = app.settings['branding'] as Map? ?? {};
    final splash = (branding['splashImage'] ?? '').toString();
    final secs = (branding['splashSeconds'] as num?)?.toInt() ?? 2;

    if (app.settingsLoaded && !pushStarted) {
      pushStarted = true;
      push.init((app.settings['push'] as Map?)?['android'] as Map?).then((_) => push.register());
    }
    final ready = auth.ready && app.settingsLoaded && minTimeDone;
    if (ready && splash.isNotEmpty && secs > 0 && !app.splashShown) {
      return _AdminSplash(image: splash, bg: branding['splashBg']?.toString(), seconds: secs, onDone: () => app.markSplashShown());
    }
    return AnimatedSwitcher(
      duration: const Duration(milliseconds: 400),
      child: ready ? const Shell() : const _Splash(),
    );
  }
}

class _Splash extends StatelessWidget {
  const _Splash();
  @override
  Widget build(BuildContext context) => const Scaffold(
        backgroundColor: Colors.white,
        body: Center(child: Padding(padding: EdgeInsets.all(32), child: FullLogo(height: 150))),
      );
}

class _AdminSplash extends StatefulWidget {
  final String image;
  final String? bg;
  final int seconds;
  final VoidCallback onDone;
  const _AdminSplash({required this.image, this.bg, required this.seconds, required this.onDone});
  @override
  State<_AdminSplash> createState() => _AdminSplashState();
}

class _AdminSplashState extends State<_AdminSplash> {
  @override
  void initState() {
    super.initState();
    Future.delayed(Duration(seconds: widget.seconds), widget.onDone);
  }

  Color _bg() {
    final h = (widget.bg ?? '#FFFFFF').replaceAll('#', '');
    return Color(int.tryParse('FF$h', radix: 16) ?? 0xFFFFFFFF);
  }

  @override
  Widget build(BuildContext context) => Scaffold(
        backgroundColor: _bg(),
        body: GestureDetector(
          onTap: widget.onDone,
          child: TweenAnimationBuilder<double>(
            tween: Tween(begin: 0.92, end: 1),
            duration: const Duration(milliseconds: 900),
            curve: Curves.easeOutBack,
            builder: (_, v, child) => Transform.scale(scale: v, child: Opacity(opacity: ((v - 0.92) / 0.08).clamp(0, 1), child: child)),
            child: SizedBox.expand(child: NetImg(widget.image, fit: BoxFit.contain)),
          ),
        ),
      );
}
