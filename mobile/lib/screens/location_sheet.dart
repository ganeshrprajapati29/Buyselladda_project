import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import '../core/locations.dart';
import '../core/theme.dart';
import '../providers/app_provider.dart';

Future<void> showLocationSheet(BuildContext context) => showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(borderRadius: BorderRadius.vertical(top: Radius.circular(20))),
      builder: (_) => const _LocationSheet(),
    );

class _LocationSheet extends StatefulWidget {
  const _LocationSheet();
  @override
  State<_LocationSheet> createState() => _LocationSheetState();
}

class _LocationSheetState extends State<_LocationSheet> {
  String q = '';

  @override
  Widget build(BuildContext context) {
    final s = q.trim().toLowerCase();
    final list = s.isEmpty
        ? kAllCities.where((c) => kPopular.contains(c['city'])).toList()
        : kAllCities.where((c) => c['city']!.toLowerCase().contains(s) || c['state']!.toLowerCase().contains(s)).take(50).toList();
    void choose(Map<String, String>? l) {
      context.read<AppProvider>().setLocation(l);
      Navigator.pop(context);
    }

    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.85,
      maxChildSize: 0.95,
      builder: (_, ctrl) => Padding(
        padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
        child: Column(children: [
          const SizedBox(height: 10),
          Container(width: 40, height: 4, decoration: BoxDecoration(color: AppColors.border, borderRadius: BorderRadius.circular(2))),
          const Padding(padding: EdgeInsets.all(16), child: Text('Choose location', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800))),
          Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: TextField(onChanged: (v) => setState(() => q = v), decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Search city or state')),
          ),
          Expanded(
            child: ListView(controller: ctrl, children: [
              Builder(builder: (_) {
                final app = context.watch<AppProvider>();
                return ListTile(
                  leading: app.detecting
                      ? const SizedBox(width: 24, height: 24, child: CircularProgressIndicator(strokeWidth: 2.5))
                      : const Icon(Icons.my_location, color: AppColors.brandLight),
                  title: Text(app.detecting ? 'Detecting your location…' : 'Use current location', style: const TextStyle(fontWeight: FontWeight.w800, color: AppColors.brandLight)),
                  subtitle: const Text('Allow location access to see ads near you'),
                  onTap: app.detecting
                      ? null
                      : () async {
                          final messenger = ScaffoldMessenger.of(context);
                          final nav = Navigator.of(context);
                          try {
                            final l = await context.read<AppProvider>().detectLocation();
                            nav.pop();
                            messenger.showSnackBar(SnackBar(content: Text('Location set to ${l['city']}')));
                          } catch (e) {
                            messenger.showSnackBar(SnackBar(content: Text(e.toString())));
                          }
                        },
                );
              }),
              const Divider(height: 1),
              ListTile(leading: const Icon(Icons.public, color: AppColors.brandLight), title: const Text('All India', style: TextStyle(fontWeight: FontWeight.w700)), onTap: () => choose(null)),
              Padding(padding: const EdgeInsets.fromLTRB(16, 8, 16, 4), child: Text(s.isEmpty ? 'POPULAR LOCATIONS' : 'RESULTS', style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w800, color: AppColors.muted))),
              for (final c in list)
                ListTile(leading: const Icon(Icons.location_on_outlined), title: Text(c['city']!), subtitle: Text(c['state']!), onTap: () => choose(c)),
              if (list.isEmpty) const Padding(padding: EdgeInsets.all(24), child: Text('No matching city', textAlign: TextAlign.center)),
            ]),
          ),
        ]),
      ),
    );
  }
}
