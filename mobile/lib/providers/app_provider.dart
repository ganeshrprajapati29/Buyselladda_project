import 'dart:convert';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../core/api.dart';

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
    await loadCategories();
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
