import 'dart:convert';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/api.dart';
import '../core/locations.dart';

class AppProvider extends ChangeNotifier {
  List<Map<String, dynamic>> categories = [];
  Map<String, String>? location;
  bool loadingCats = false;

  Future<void> init() async {
    final p = await SharedPreferences.getInstance();
    final s = p.getString('bsa_location');
    if (s != null) {
      try {
        location = Map<String, String>.from(jsonDecode(s));
      } catch (_) {}
    }
    await Future.wait([loadCategories(), _loadLocations(), _loadSettings()]);
  }

  Map<String, dynamic> settings = {};
  bool settingsLoaded = false;
  bool splashShown = false;

  void markSplashShown() {
    splashShown = true;
    notifyListeners();
  }

  Future<void> _loadSettings() async {
    try {
      settings = Map<String, dynamic>.from((await api.get('/settings/public'))['settings']);
    } catch (_) {}
    settingsLoaded = true;
    notifyListeners();
  }

  Future<void> _loadLocations() async {
    try {
      final d = await api.get('/locations');
      final states = (d['states'] as Map).map((k, v) => MapEntry(k.toString(), List<String>.from(v as List)));
      if (states.isNotEmpty) kStates = states;
      final pop = (d['popular'] as List? ?? []).map((e) => e['city'].toString()).toList();
      if (pop.isNotEmpty) kPopular = pop;
      notifyListeners();
    } catch (_) {}
  }

  Future<void> loadCategories() async {
    loadingCats = true;
    notifyListeners();
    try {
      final d = await api.get('/categories');
      categories = List<Map<String, dynamic>>.from((d['categories'] as List).map((e) => Map<String, dynamic>.from(e)));
    } catch (_) {}
    loadingCats = false;
    notifyListeners();
  }

  Future<void> setLocation(Map<String, String>? loc) async {
    location = loc;
    notifyListeners();
    final p = await SharedPreferences.getInstance();
    if (loc == null) {
      await p.remove('bsa_location');
    } else {
      await p.setString('bsa_location', jsonEncode(loc));
    }
  }

  /// Returns {category, parent} for a slug
  Map<String, dynamic>? find(String slug) {
    for (final c in categories) {
      if (c['slug'] == slug) return {'category': c, 'parent': null};
      for (final s in (c['children'] as List? ?? [])) {
        if (s['slug'] == slug) return {'category': Map<String, dynamic>.from(s), 'parent': c};
      }
    }
    return null;
  }
}
