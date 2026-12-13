import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../core/api.dart';
import '../core/locations.dart';
import '../core/theme.dart';
import '../providers/app_provider.dart';
import '../providers/auth_provider.dart';
import '../widgets/common.dart';
import 'ad_detail_screen.dart';
import 'premium_screens.dart';

const _maxImages = 12;

class CategoryPickScreen extends StatelessWidget {
  const CategoryPickScreen({super.key});
  @override
  Widget build(BuildContext context) {
    final cats = context.watch<AppProvider>().categories;
    return Scaffold(
      appBar: AppBar(title: const Text('What are you offering?')),
      body: cats.isEmpty
          ? const Center(child: CircularProgressIndicator())
          : GridView.builder(
              padding: const EdgeInsets.all(12),
              gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(crossAxisCount: 2, mainAxisSpacing: 10, crossAxisSpacing: 10, childAspectRatio: 1.5),
              itemCount: cats.length,
              itemBuilder: (_, i) {
                final c = cats[i];
                final children = (c['children'] as List? ?? []).cast<Map>();
                return InkWell(
                  borderRadius: BorderRadius.circular(12),
                  onTap: () => Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => children.isEmpty ? PostAdFormScreen(category: c) : _SubPick(category: c, children: children),
                    ),
                  ),
                  child: Card(
                    child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                      Icon(categoryIcon(c['icon']), size: 34, color: AppColors.brand),
                      const SizedBox(height: 8),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 8),
                        child: Text(c['name'], textAlign: TextAlign.center, maxLines: 2, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13)),
                      ),
                    ]),
                  ),
                );
              },
            ),
    );
  }
}

class _SubPick extends StatelessWidget {
  final Map category;
  final List<Map> children;
  const _SubPick({required this.category, required this.children});
  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: Text(category['name'])),
        body: ListView.separated(
          itemCount: children.length,
          separatorBuilder: (_, _) => const Divider(),
          itemBuilder: (_, i) => ListTile(
            tileColor: Colors.white,
            title: Text(children[i]['name']),
            trailing: const Icon(Icons.chevron_right),
            onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => PostAdFormScreen(category: category, sub: children[i]))),
          ),
        ),
      );
}

class PostAdFormScreen extends StatefulWidget {
  final Map? category;
  final Map? sub;
  final String? editId;
  const PostAdFormScreen({super.key, this.category, this.sub, this.editId});
  @override
  State<PostAdFormScreen> createState() => _PostAdFormScreenState();
}

class _PostAdFormScreenState extends State<PostAdFormScreen> {
  final _form = GlobalKey<FormState>();
  final title = TextEditingController();
  final desc = TextEditingController();
  final priceCtrl = TextEditingController();
  final locality = TextEditingController();
  final Map<String, TextEditingController> textAttrs = {};
  Map? cat, sub;
  Map<String, String> attrs = {};
  List<String> images = [];
  bool negotiable = true, busy = false, uploading = false, loading = false;
  String condition = '';
  String? state, city;

  bool get editing => widget.editId != null;
  List<Map> get fields => [...(cat?['fields'] as List? ?? []).cast<Map>(), ...(sub?['fields'] as List? ?? []).cast<Map>()];
  bool get isJob => cat?['slug'] == 'jobs';

  @override
  void initState() {
    super.initState();
    cat = widget.category;
    sub = widget.sub;
    final u = context.read<AuthProvider>().user;
    final ust = u?['location']?['state']?.toString();
    if (ust != null && kStates.containsKey(ust)) {
      state = ust;
      final uc = u?['location']?['city']?.toString();
      if (kStates[ust]!.contains(uc)) city = uc;
    }
    if (editing) _loadAd();
  }

  @override
  void dispose() {
    for (final c in [title, desc, priceCtrl, locality, ...textAttrs.values]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _loadAd() async {
    setState(() => loading = true);
    try {
      final d = await api.get('/ads/${widget.editId}');
      final a = d['ad'] as Map;
      final app = mounted ? context.read<AppProvider>() : null;
      final root = app?.categories.firstWhere((c) => c['_id'] == a['category']['_id'], orElse: () => Map<String, dynamic>.from(a['category']));
      cat = root;
      final subId = a['subcategory']?['_id'];
      sub = subId == null ? null : (root?['children'] as List? ?? []).cast<Map>().firstWhere((s) => s['_id'] == subId, orElse: () => a['subcategory']);
      title.text = a['title'];
      desc.text = a['description'];
      priceCtrl.text = '${a['price']}';
      negotiable = a['negotiable'] == true;
      condition = a['condition'] ?? '';
      attrs = Map<String, String>.from((a['attributes'] as Map? ?? {}).map((k, v) => MapEntry(k.toString(), v.toString())));
      images = (a['images'] as List).map((e) => e.toString()).toList();
      final loc = a['location'] as Map;
      state = kStates.containsKey(loc['state']) ? loc['state'] : null;
      city = loc['city'];
      locality.text = loc['locality'] ?? '';
    } catch (e) {
      if (mounted) {
        toast(context, e.toString(), error: true);
        Navigator.pop(context);
      }
    }
    if (mounted) setState(() => loading = false);
  }

  TextEditingController _ctrl(String key) => textAttrs.putIfAbsent(key, () => TextEditingController(text: attrs[key] ?? ''));

  Future<void> _pick(ImageSource src) async {
    final left = _maxImages - images.length;
    if (left <= 0) return toast(context, 'Maximum $_maxImages photos');
    final picker = ImagePicker();
    List<XFile> files;
    if (src == ImageSource.camera) {
      final f = await picker.pickImage(source: src, imageQuality: 80, maxWidth: 1600);
      files = f == null ? [] : [f];
    } else {
      files = await picker.pickMultiImage(imageQuality: 80, maxWidth: 1600, limit: left > 1 ? left : null);
    }
    if (files.isEmpty) return;
    setState(() => uploading = true);
    try {
      final urls = await api.upload(files.take(left).map((f) => f.path).toList());
      setState(() => images.addAll(urls));
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => uploading = false);
  }

  void _photoSource() => showModalBottomSheet(
        context: context,
        builder: (ctx) => SafeArea(
          child: Column(mainAxisSize: MainAxisSize.min, children: [
            ListTile(leading: const Icon(Icons.camera_alt_outlined), title: const Text('Take a photo'), onTap: () { Navigator.pop(ctx); _pick(ImageSource.camera); }),
            ListTile(leading: const Icon(Icons.photo_library_outlined), title: const Text('Choose from gallery'), onTap: () { Navigator.pop(ctx); _pick(ImageSource.gallery); }),
          ]),
        ),
      );

  Future<void> _submit() async {
    if (!_form.currentState!.validate()) return;
    if (images.isEmpty) return toast(context, 'Please add at least one photo', error: true);
    for (final f in fields) {
      final v = f['type'] == 'select' ? attrs[f['key']] : _ctrl(f['key']).text.trim();
      if (f['required'] == true && (v == null || v.isEmpty)) return toast(context, '${f['label']} is required', error: true);
    }
    final a = <String, String>{};
    for (final f in fields) {
      final v = f['type'] == 'select' ? attrs[f['key']] : _ctrl(f['key']).text.trim();
      if (v != null && v.isNotEmpty) a[f['key']] = v;
    }
    setState(() => busy = true);
    final body = {
      'title': title.text.trim(),
      'description': desc.text.trim(),
      'price': int.tryParse(priceCtrl.text) ?? 0,
      'negotiable': negotiable,
      'condition': isJob ? '' : condition,
      'category': cat!['_id'],
      'subcategory': sub?['_id'],
      'attributes': a,
      'images': images,
      'location': {'state': state, 'city': city, 'locality': locality.text.trim()},
    };
    try {
      final d = editing ? await api.put('/ads/${widget.editId}', body) : await api.post('/ads', body);
      if (!mounted) return;
      final ad = d['ad'] as Map;
      if (editing) {
        toast(context, 'Ad updated');
        Navigator.pop(context, true);
      } else {
        Navigator.of(context).popUntil((r) => r.isFirst);
        Navigator.push(context, MaterialPageRoute(builder: (_) => _PostedScreen(ad: ad)));
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      if (e.code == 'AD_LIMIT') {
        final buy = await showDialog<bool>(
          context: context,
          builder: (c) => AlertDialog(
            icon: const Icon(Icons.workspace_premium, color: AppColors.accent, size: 40),
            title: const Text('Free ad limit reached'),
            content: Text(e.message),
            actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Later')), FilledButton(onPressed: () => Navigator.pop(c, true), child: const Text('Buy extra ads'))],
          ),
        );
        if (buy == true && mounted) {
          await Navigator.push(context, MaterialPageRoute(builder: (_) => PackagesScreen(initialTab: 1, categoryId: cat!['_id'])));
        }
      } else {
        toast(context, e.toString(), error: true);
      }
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => busy = false);
  }

  Widget _section(String t, List<Widget> children) => Container(
        color: Colors.white,
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.all(16),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(t, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
          const SizedBox(height: 12),
          ...children,
        ]),
      );

  Widget _chips(List<String> opts, String? value, void Function(String?) onSel, {List<String>? labels}) => Wrap(spacing: 8, runSpacing: 8, children: [
        for (var i = 0; i < opts.length; i++)
          ChoiceChip(label: Text(labels?[i] ?? opts[i]), selected: value == opts[i], onSelected: (s) => setState(() => onSel(s ? opts[i] : null))),
      ]);

  @override
  Widget build(BuildContext context) {
    if (loading || cat == null) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    final cities = state == null ? <String>[] : [...kStates[state]!, if (city != null && !kStates[state]!.contains(city)) city!];

    return Scaffold(
      appBar: AppBar(title: Text(editing ? 'Edit ad' : 'Include some details')),
      body: Form(
        key: _form,
        child: ListView(children: [
          Container(
            color: Colors.white,
            padding: const EdgeInsets.all(16),
            margin: const EdgeInsets.only(bottom: 10),
            child: Row(children: [
              Icon(categoryIcon(cat!['icon']), color: AppColors.brand),
              const SizedBox(width: 10),
              Expanded(child: Text('${cat!['name']}${sub != null ? ' / ${sub!['name']}' : ''}', style: const TextStyle(fontWeight: FontWeight.w700))),
            ]),
          ),
          _section('Details', [
            for (final f in fields) ...[
              Text('${f['label']}${f['required'] == true ? ' *' : ''}', style: const TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              if (f['type'] == 'select')
                _chips(List<String>.from(f['options'] ?? []), attrs[f['key']], (v) => v == null ? attrs.remove(f['key']) : attrs[f['key']] = v)
              else
                TextFormField(
                  controller: _ctrl(f['key']),
                  keyboardType: f['type'] == 'number' ? TextInputType.number : TextInputType.text,
                  inputFormatters: f['type'] == 'number' ? [FilteringTextInputFormatter.digitsOnly] : null,
                ),
              const SizedBox(height: 16),
            ],
            if (!isJob) ...[
              const Text('Condition', style: TextStyle(fontWeight: FontWeight.w600)),
              const SizedBox(height: 8),
              _chips(['new', 'used'], condition.isEmpty ? null : condition, (v) => condition = v ?? '', labels: ['New', 'Used']),
              const SizedBox(height: 16),
            ],
            TextFormField(
              controller: title,
              maxLength: 90,
              decoration: const InputDecoration(labelText: 'Ad title *', helperText: 'Mention key features (e.g. brand, model, age, type)'),
              validator: (v) => (v ?? '').trim().length < 5 ? 'Title must be at least 5 characters' : null,
            ),
            const SizedBox(height: 10),
            TextFormField(
              controller: desc,
              maxLines: 5,
              maxLength: 4000,
              decoration: const InputDecoration(labelText: 'Description *', alignLabelWithHint: true, helperText: 'Include condition, features and reason for selling'),
              validator: (v) => (v ?? '').trim().length < 10 ? 'Description must be at least 10 characters' : null,
            ),
          ]),
          _section(isJob ? 'Set salary' : 'Set a price', [
            TextFormField(
              controller: priceCtrl,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly],
              decoration: const InputDecoration(prefixText: '₹ ', labelText: 'Price *'),
              validator: (v) => (v ?? '').isEmpty ? 'Please enter a price' : null,
            ),
            CheckboxListTile(value: negotiable, onChanged: (v) => setState(() => negotiable = v ?? false), title: const Text('Price is negotiable'), contentPadding: EdgeInsets.zero, controlAffinity: ListTileControlAffinity.leading),
          ]),
          _section('Upload up to $_maxImages photos', [
            const Text('The first photo is the cover. Long-press a photo to make it the cover.', style: TextStyle(fontSize: 12, color: AppColors.muted)),
            const SizedBox(height: 10),
            GridView.count(
              crossAxisCount: 3,
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              mainAxisSpacing: 8,
              crossAxisSpacing: 8,
              children: [
                for (var i = 0; i < images.length; i++)
                  GestureDetector(
                    onLongPress: () => setState(() => images.insert(0, images.removeAt(i))),
                    child: Stack(fit: StackFit.expand, children: [
                      ClipRRect(borderRadius: BorderRadius.circular(8), child: NetImg(images[i])),
                      if (i == 0)
                        Positioned(
                          left: 0, right: 0, bottom: 0,
                          child: Container(
                            decoration: const BoxDecoration(color: AppColors.accent, borderRadius: BorderRadius.vertical(bottom: Radius.circular(8))),
                            child: const Text('COVER', textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontSize: 10, fontWeight: FontWeight.w800)),
                          ),
                        ),
                      Positioned(
                        right: 4, top: 4,
                        child: GestureDetector(
                          onTap: () => setState(() => images.removeAt(i)),
                          child: const CircleAvatar(radius: 12, backgroundColor: Colors.black54, child: Icon(Icons.close, size: 14, color: Colors.white)),
                        ),
                      ),
                    ]),
                  ),
                if (images.length < _maxImages)
                  InkWell(
                    onTap: uploading ? null : _photoSource,
                    child: Container(
                      decoration: BoxDecoration(border: Border.all(color: AppColors.border, width: 2), borderRadius: BorderRadius.circular(8)),
                      child: uploading
                          ? const Center(child: CircularProgressIndicator())
                          : const Column(mainAxisAlignment: MainAxisAlignment.center, children: [Icon(Icons.add_a_photo_outlined, color: AppColors.brand), SizedBox(height: 4), Text('Add photo', style: TextStyle(fontSize: 12))]),
                    ),
                  ),
              ],
            ),
          ]),
          _section('Confirm your location', [
            DropdownButtonFormField<String>(
              initialValue: state,
              isExpanded: true,
              decoration: const InputDecoration(labelText: 'State *'),
              items: kStates.keys.map((s) => DropdownMenuItem(value: s, child: Text(s))).toList(),
              onChanged: (v) => setState(() { state = v; city = null; }),
              validator: (v) => v == null ? 'Select a state' : null,
            ),
            const SizedBox(height: 12),
            DropdownButtonFormField<String>(
              key: ValueKey(state),
              initialValue: city,
              isExpanded: true,
              decoration: const InputDecoration(labelText: 'City *'),
              items: cities.map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
              onChanged: (v) => setState(() => city = v),
              validator: (v) => v == null ? 'Select a city' : null,
            ),
            const SizedBox(height: 12),
            TextFormField(controller: locality, maxLength: 80, decoration: const InputDecoration(labelText: 'Locality / Area')),
          ]),
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 6, 16, 30),
            child: ElevatedButton(
              onPressed: busy || uploading ? null : _submit,
              child: busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white)) : Text(editing ? 'Save changes' : 'Post now'),
            ),
          ),
        ]),
      ),
    );
  }
}

class _PostedScreen extends StatelessWidget {
  final Map ad;
  const _PostedScreen({required this.ad});
  @override
  Widget build(BuildContext context) {
    final live = ad['status'] == 'active';
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(),
      body: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(mainAxisAlignment: MainAxisAlignment.center, children: [
          const Icon(Icons.check_circle, color: Color(0xFF16A34A), size: 96),
          const SizedBox(height: 18),
          Text(live ? 'Congratulations!\nYour ad is live' : 'Your ad has been submitted', textAlign: TextAlign.center, style: const TextStyle(fontSize: 22, fontWeight: FontWeight.w900)),
          const SizedBox(height: 8),
          Text(live ? 'Buyers can now see and contact you.' : 'It will go live after a quick review.', textAlign: TextAlign.center, style: const TextStyle(color: AppColors.muted)),
          const SizedBox(height: 30),
          ElevatedButton(
            onPressed: () => Navigator.pushReplacement(context, MaterialPageRoute(builder: (_) => AdDetailScreen(id: ad['_id']))),
            child: const Text('Preview ad'),
          ),
          const SizedBox(height: 10),
          OutlinedButton(onPressed: () => Navigator.pop(context), child: const Text('Done')),
        ]),
      ),
    );
  }
}
