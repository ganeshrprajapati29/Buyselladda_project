import 'dart:async';
import 'package:material_ui/material_ui.dart';
import '../core/api.dart';
import '../core/socket.dart';
import '../core/push.dart';

class AuthProvider extends ChangeNotifier {
  Map<String, dynamic>? user;
  bool ready = false;
  int unreadChats = 0;
  int unreadNotifs = 0;
  StreamSubscription? _sub;

  bool get loggedIn => user != null;
  String get id => user?['_id']?.toString() ?? '';

  Future<void> init() async {
    api.onUnauthorized = () => _clear();
    await api.loadToken();
    if (api.token != null) {
      try {
        final d = await api.get('/auth/me');
        user = Map<String, dynamic>.from(d['user']);
        _afterLogin();
      } on ApiException catch (e) {
        if (e.status == 401 || e.status == 403) await api.saveToken(null);
      } catch (_) {}
    }
    ready = true;
    notifyListeners();
  }

  Future<void> setSession(String token, Map user) async {
    await api.saveToken(token);
    this.user = Map<String, dynamic>.from(user);
    _afterLogin();
    notifyListeners();
  }

  void setUser(Map u) {
    user = Map<String, dynamic>.from(u);
    notifyListeners();
  }

  void _afterLogin() {
    socket.connect();
    push.register();
    refreshCounts();
    _sub?.cancel();
    _sub = socket.events.listen((e) {
      if (e.key == 'message:new') {
        final m = e.value is Map ? e.value['message'] : null;
        if (m != null && m['sender'].toString() != id) {
          unreadChats++;
          notifyListeners();
        }
      } else if (e.key == 'notification') {
        unreadNotifs++;
        notifyListeners();
        // Without Firebase there is no push, so ring from the realtime event while the app is open
        final n = e.value is Map ? e.value as Map : const {};
        if (!push.ready && (n['title'] ?? '').toString().isNotEmpty) {
          push.showLocal(n['title'].toString(), (n['body'] ?? '').toString(), link: n['link']?.toString());
        }
      } else if (e.key == 'banned') {
        logout();
      }
    });
  }

  Future<void> refreshCounts() async {
    if (!loggedIn) return;
    try {
      final r = await Future.wait([api.get('/chats/unread-count'), api.get('/notifications')]);
      unreadChats = (r[0]['count'] as num?)?.toInt() ?? 0;
      unreadNotifs = (r[1]['unread'] as num?)?.toInt() ?? 0;
      notifyListeners();
    } catch (_) {}
  }

  bool isFavorite(String adId) => (user?['favorites'] as List? ?? []).map((e) => e.toString()).contains(adId);

  Future<bool> toggleFavorite(String adId) async {
    final d = await api.post('/users/me/favorites/$adId');
    final fav = d['isFavorite'] == true;
    final list = (user?['favorites'] as List? ?? []).map((e) => e.toString()).toList();
    fav ? list.add(adId) : list.remove(adId);
    user?['favorites'] = list;
    notifyListeners();
    return fav;
  }

  void _clear() {
    user = null;
    unreadChats = 0;
    unreadNotifs = 0;
    _sub?.cancel();
    socket.disconnect();
    notifyListeners();
  }

  Future<void> logout() async {
    await push.unregister();
    await api.saveToken(null);
    _clear();
  }
}
