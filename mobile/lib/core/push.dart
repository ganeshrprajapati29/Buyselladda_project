import 'dart:async';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:material_ui/material_ui.dart';
import 'api.dart';
import 'links.dart';

/// Firebase push, initialised at runtime with the Android config uploaded in Admin > Integrations.
/// No google-services.json is compiled into the APK, so the project can be changed from admin anytime.
class PushService {
  PushService._();
  static final PushService instance = PushService._();
  static final navKey = GlobalKey<NavigatorState>();
  static final messengerKey = GlobalKey<ScaffoldMessengerState>();

  // Notification channel with the BuySellAdda chime (android/app/src/main/res/raw/bsa_notify.ogg)
  static const channel = AndroidNotificationChannel(
    'bsa_alerts',
    'Chats & alerts',
    description: 'New messages, offers and updates on your ads',
    importance: Importance.high,
    playSound: true,
    sound: RawResourceAndroidNotificationSound('bsa_notify'),
    enableVibration: true,
  );
  final _local = FlutterLocalNotificationsPlugin();
  bool _localReady = false;
  int _nid = 0;

  /// Creates the sound channel; safe to call before Firebase is configured
  Future<void> initLocal() async {
    if (_localReady || kIsWeb) return;
    try {
      await _local.initialize(
        settings: const InitializationSettings(android: AndroidInitializationSettings('@mipmap/ic_launcher')),
        onDidReceiveNotificationResponse: (r) => _open(r.payload),
      );
      final android = _local.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
      await android?.createNotificationChannel(channel);
      _localReady = true;
    } catch (e) {
      debugPrint('Local notifications init failed: $e');
    }
  }

  /// Shows a system notification with sound (used while the app is open)
  Future<void> showLocal(String title, String body, {String? link}) async {
    await initLocal();
    if (!_localReady) return;
    try {
      await _local.show(
        id: _nid++,
        title: title,
        body: body,
        payload: link,
        notificationDetails: NotificationDetails(
          android: AndroidNotificationDetails(channel.id, channel.name,
              channelDescription: channel.description,
              importance: Importance.high,
              priority: Priority.high,
              playSound: true,
              sound: channel.sound,
              color: const Color(0xFF0B5ED7),
              styleInformation: BigTextStyleInformation(body)),
        ),
      );
    } catch (e) {
      debugPrint('Show notification failed: $e');
    }
  }

  bool _ready = false;
  /// true when Firebase push is connected (then FCM brings its own notification)
  bool get ready => _ready;
  String? token;
  StreamSubscription? _subA, _subB, _subC;

  Future<void> init(Map? cfg) async {
    if (_ready || cfg == null || (cfg['apiKey'] ?? '').toString().isEmpty) return;
    try {
      if (Firebase.apps.isEmpty) {
        await Firebase.initializeApp(
          options: FirebaseOptions(
            apiKey: cfg['apiKey'].toString(),
            appId: cfg['appId'].toString(),
            messagingSenderId: cfg['messagingSenderId'].toString(),
            projectId: cfg['projectId'].toString(),
            storageBucket: (cfg['storageBucket'] ?? '').toString().isEmpty ? null : cfg['storageBucket'].toString(),
          ),
        );
      }
      await initLocal();
      final m = FirebaseMessaging.instance;
      await m.requestPermission(alert: true, badge: true, sound: true);
      // ignore: deprecated_member_use
      token = await m.getToken();
      // ignore: deprecated_member_use
      _subA = m.onTokenRefresh.listen((t) { token = t; register(); });
      _subB = FirebaseMessaging.onMessage.listen((msg) {
        final title = msg.notification?.title ?? msg.data['title'] ?? 'BuySellAdda';
        final body = msg.notification?.body ?? msg.data['body'] ?? '';
        // app is open: Android does not show FCM notifications itself, so show one with our sound
        showLocal(title.toString(), body.toString(), link: msg.data['link']?.toString());
        messengerKey.currentState?.showSnackBar(SnackBar(
          behavior: SnackBarBehavior.floating,
          content: Text(body.isEmpty ? title : '$title\n$body', maxLines: 3),
          action: (msg.data['link'] ?? '').toString().isNotEmpty ? SnackBarAction(label: 'OPEN', onPressed: () => _open(msg.data['link'])) : null,
        ));
      });
      _subC = FirebaseMessaging.onMessageOpenedApp.listen((msg) => _open(msg.data['link']));
      final initial = await m.getInitialMessage();
      if (initial != null) Future.delayed(const Duration(seconds: 2), () => _open(initial.data['link']));
      _ready = true;
      await register();
    } catch (e) {
      debugPrint('Push init failed: $e');
    }
  }

  void _open(dynamic link) {
    final ctx = navKey.currentContext;
    if (ctx != null) openLink(ctx, link?.toString());
  }

  /// Saves this device token for the logged-in user
  Future<void> register() async {
    if (token == null || api.token == null) return;
    try { await api.post('/auth/push-token', {'token': token, 'platform': 'android'}); } catch (_) {}
  }

  Future<void> unregister() async {
    if (token == null || api.token == null) return;
    try { await api.dio.delete('/auth/push-token', data: {'token': token}); } catch (_) {}
  }

  void dispose() { _subA?.cancel(); _subB?.cancel(); _subC?.cancel(); }
}

final push = PushService.instance;
