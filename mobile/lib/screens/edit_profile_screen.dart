import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../core/api.dart';
import '../core/locations.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../widgets/common.dart';

class EditProfileScreen extends StatefulWidget {
  const EditProfileScreen({super.key});
  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  late final Map u = context.read<AuthProvider>().user!;
  late final name = TextEditingController(text: u['name']);
  late final about = TextEditingController(text: u['about'] ?? '');
  late final phone = TextEditingController(text: u['phone'] ?? '');
  late final email = TextEditingController(text: u['email'] ?? '');
  final curPw = TextEditingController();
  final newPw = TextEditingController();
  late bool showPhone = u['showPhone'] != false;
  late String? state = kStates.containsKey(u['location']?['state']) ? u['location']['state'] : null;
  late String? city = state != null && kStates[state]!.contains(u['location']?['city']) ? u['location']['city'] : null;
  bool busy = false, pwBusy = false, avatarBusy = false;

  @override
  void dispose() {
    for (final c in [name, about, phone, email, curPw, newPw]) {
      c.dispose();
    }
    super.dispose();
  }

  Future<void> _avatar() async {
    final f = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 80, maxWidth: 800);
    if (f == null) return;
    setState(() => avatarBusy = true);
    try {
      final urls = await api.upload([f.path]);
      final d = await api.put('/users/me', {'avatar': urls.first});
      if (mounted) context.read<AuthProvider>().setUser(d['user']);
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => avatarBusy = false);
  }

  Future<void> _save() async {
    setState(() => busy = true);
    try {
      final d = await api.put('/users/me', {
        'name': name.text.trim(),
        'about': about.text.trim(),
        'phone': phone.text.trim(),
        'email': email.text.trim(),
        'showPhone': showPhone,
        'location': {'state': state ?? '', 'city': city ?? ''},
      });
      if (!mounted) return;
      context.read<AuthProvider>().setUser(d['user']);
      toast(context, 'Profile saved');
      Navigator.pop(context);
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => busy = false);
  }

  Future<void> _changePw() async {
    setState(() => pwBusy = true);
    try {
      await api.put('/auth/password', {'currentPassword': curPw.text, 'newPassword': newPw.text});
      curPw.clear();
      newPw.clear();
      if (mounted) toast(context, 'Password updated');
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
    if (mounted) setState(() => pwBusy = false);
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<AuthProvider>().user;
    return Scaffold(
      appBar: AppBar(title: const Text('Edit profile')),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        Center(
          child: Stack(children: [
            Avatar(user, size: 100),
            Positioned(
              right: 0,
              bottom: 0,
              child: CircleAvatar(
                backgroundColor: AppColors.brand,
                child: avatarBusy
                    ? const SizedBox(width: 18, height: 18, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                    : IconButton(onPressed: _avatar, icon: const Icon(Icons.camera_alt, color: Colors.white, size: 18)),
              ),
            ),
          ]),
        ),
        const SizedBox(height: 20),
        TextField(controller: name, decoration: const InputDecoration(labelText: 'Name')),
        const SizedBox(height: 12),
        TextField(controller: about, maxLines: 3, maxLength: 300, decoration: const InputDecoration(labelText: 'About me')),
        const SizedBox(height: 4),
        TextField(controller: phone, keyboardType: TextInputType.phone, maxLength: 10, inputFormatters: [FilteringTextInputFormatter.digitsOnly], decoration: const InputDecoration(labelText: 'Phone', prefixText: '+91 ', counterText: '')),
        const SizedBox(height: 12),
        TextField(controller: email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email')),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          initialValue: state,
          isExpanded: true,
          decoration: const InputDecoration(labelText: 'State'),
          items: kStates.keys.map((s) => DropdownMenuItem(value: s, child: Text(s))).toList(),
          onChanged: (v) => setState(() { state = v; city = null; }),
        ),
        const SizedBox(height: 12),
        DropdownButtonFormField<String>(
          key: ValueKey(state),
          initialValue: city,
          isExpanded: true,
          decoration: const InputDecoration(labelText: 'City'),
          items: (state == null ? <String>[] : kStates[state]!).map((c) => DropdownMenuItem(value: c, child: Text(c))).toList(),
          onChanged: (v) => setState(() => city = v),
        ),
        SwitchListTile(value: showPhone, onChanged: (v) => setState(() => showPhone = v), title: const Text('Show my phone number on ads'), contentPadding: EdgeInsets.zero),
        const SizedBox(height: 8),
        ElevatedButton(onPressed: busy ? null : _save, child: busy ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.5, color: Colors.white)) : const Text('Save changes')),
        const Divider(height: 48),
        const Text('Change password', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        TextField(controller: curPw, obscureText: true, decoration: const InputDecoration(labelText: 'Current password', helperText: 'Leave empty if you log in with OTP')),
        const SizedBox(height: 12),
        TextField(controller: newPw, obscureText: true, decoration: const InputDecoration(labelText: 'New password (min 6)')),
        const SizedBox(height: 12),
        OutlinedButton(onPressed: pwBusy ? null : _changePw, child: const Text('Update password')),
        const SizedBox(height: 30),
      ]),
    );
  }
}
