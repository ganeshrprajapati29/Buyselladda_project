import 'dart:convert';
import 'package:material_ui/material_ui.dart';
import 'package:geolocator/geolocator.dart';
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
    // First launch: ask for the current location once (like OLX)
    if (location == null && !(p.getBool('bsa_geo_asked') ?? false)) {
      await p.setBool('bsa_geo_asked', true);
      try { await detectLocation(); } catch (_) {}
    }
  }

  bool detecting = false;

  /// Asks for location permission, reads GPS and maps it to a city on our list
  Future<Map<String, String>> detectLocation() async {
    detecting = true;
    notifyListeners();
    try {
      if (!await Geolocator.isLocationServiceEnabled()) throw 'Please turn on location (GPS) and try again';
      var perm = await Geolocator.checkPermission();
      if (perm == LocationPermission.denied) perm = await Geolocator.requestPermission();
      if (perm == LocationPermission.denied) throw 'Location permission denied';
      if (perm == LocationPermission.deniedForever) throw 'Location permission is blocked. Allow it from app settings.';
      final pos = await Geolocator.getCurrentPosition(locationSettings: const LocationSettings(accuracy: LocationAccuracy.low, timeLimit: Duration(seconds: 20)));
      final d = await api.get('/locations/reverse', {'lat': pos.latitude.toStringAsFixed(5), 'lng': pos.longitude.toStringAsFixed(5)});
      final l = Map<String, dynamic>.from(d['location']);
      final loc = {'city': l['city'].toString(), 'state': (l['state'] ?? '').toString()};
      await setLocation(loc);
      return loc;
    } finally {
      detecting = false;
      notifyListeners();
    }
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
