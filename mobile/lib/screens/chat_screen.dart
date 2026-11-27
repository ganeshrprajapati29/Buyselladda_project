import 'dart:async';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';
import '../core/api.dart';
import '../core/format.dart';
import '../core/socket.dart';
import '../core/theme.dart';
import '../providers/auth_provider.dart';
import '../widgets/common.dart';
import 'ad_detail_screen.dart';

const _buyerQuick = ['Is it available?', 'What is the final price?', 'Where can we meet?', 'Can you share more photos?'];
const _sellerQuick = ['Yes, it is available', 'Price is fixed', 'When can you come?', 'Please share your number'];

class ChatScreen extends StatefulWidget {
  final String id;
  const ChatScreen({super.key, required this.id});
  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  Map? conv;
  List<Map> msgs = [];
  bool loading = true, sending = false, offerMode = false, typing = false;
  final text = TextEditingController();
  final scroll = ScrollController();
  StreamSubscription? _sub;
  Timer? _typingTimer;
  DateTime _lastTyping = DateTime(2000);

  @override
  void initState() {
    super.initState();
    _load();
    _sub = socket.events.listen(_onEvent);
  }

  @override
  void dispose() {
    _sub?.cancel();
    _typingTimer?.cancel();
    text.dispose();
    scroll.dispose();
    super.dispose();
  }

  String get me => context.read<AuthProvider>().id;

  void _onEvent(MapEntry<String, dynamic> e) {
    final v = e.value;
    if (v is! Map || v['conversationId']?.toString() != widget.id) return;
    if (e.key == 'message:new') {
      final m = Map<String, dynamic>.from(v['message']);
      if (msgs.any((x) => x['_id'] == m['_id'])) return;
      setState(() {
        msgs.add(m);
        typing = false;
      });
      _toBottom();
      if (m['sender'].toString() != me) api.get('/chats/${widget.id}/messages').catchError((_) => <String, dynamic>{});
    } else if (e.key == 'typing') {
      setState(() => typing = true);
      _typingTimer?.cancel();
      _typingTimer = Timer(const Duration(milliseconds: 2500), () => mounted ? setState(() => typing = false) : null);
    } else if (e.key == 'message:read') {
      setState(() {
        for (final m in msgs) {
          if (m['sender'].toString() == me) m['readAt'] ??= v['readAt'];
        }
      });
    }
  }

  Future<void> _load() async {
    try {
      final r = await Future.wait([api.get('/chats/${widget.id}'), api.get('/chats/${widget.id}/messages')]);
      setState(() {
        conv = r[0]['conversation'];
        msgs = (r[1]['messages'] as List).map((e) => Map<String, dynamic>.from(e)).toList();
        loading = false;
      });
      _toBottom();
      if (mounted) context.read<AuthProvider>().refreshCounts();
    } catch (e) {
      if (mounted) {
        toast(context, e.toString(), error: true);
        Navigator.pop(context);
      }
    }
  }

  void _toBottom() => WidgetsBinding.instance.addPostFrameCallback((_) {
        if (scroll.hasClients) scroll.animateTo(scroll.position.maxScrollExtent, duration: const Duration(milliseconds: 250), curve: Curves.easeOut);
      });

  Future<bool> _send(Map<String, dynamic> body) async {
    setState(() => sending = true);
    try {
      final d = await api.post('/chats/${widget.id}/messages', body);
      final m = Map<String, dynamic>.from(d['message']);
      if (!msgs.any((x) => x['_id'] == m['_id'])) setState(() => msgs.add(m));
      _toBottom();
      return true;
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
      return false;
    } finally {
      if (mounted) setState(() => sending = false);
    }
  }

  Future<void> _submit() async {
    final t = text.text.trim();
    if (t.isEmpty) return;
    if (offerMode) {
      final n = int.tryParse(t);
      if (n == null || n <= 0) return;
      if (await _send({'type': 'offer', 'offerAmount': n})) {
        text.clear();
        setState(() => offerMode = false);
      }
    } else {
      text.clear();
      if (!await _send({'type': 'text', 'text': t})) text.text = t;
    }
  }

  Future<void> _sendImage() async {
    final f = await ImagePicker().pickImage(source: ImageSource.gallery, imageQuality: 75, maxWidth: 1400);
    if (f == null) return;
    setState(() => sending = true);
    try {
      final urls = await api.upload([f.path]);
      await _send({'type': 'image', 'image': urls.first});
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
      if (mounted) setState(() => sending = false);
    }
  }

  void _onTyping(String _) {
    final now = DateTime.now();
    if (!offerMode && now.difference(_lastTyping).inMilliseconds > 1500 && conv != null) {
      _lastTyping = now;
      socket.emit('typing', {'conversationId': widget.id, 'to': conv!['other']?['_id']});
    }
  }

  Future<void> _delete() async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (c) => AlertDialog(
        title: const Text('Delete chat?'),
        actions: [TextButton(onPressed: () => Navigator.pop(c, false), child: const Text('Cancel')), TextButton(onPressed: () => Navigator.pop(c, true), child: const Text('Delete', style: TextStyle(color: Colors.red)))],
      ),
    );
    if (ok != true) return;
    try {
      await api.delete('/chats/${widget.id}');
      if (mounted) Navigator.pop(context);
    } catch (e) {
      if (mounted) toast(context, e.toString(), error: true);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (loading) return Scaffold(appBar: AppBar(), body: const Center(child: CircularProgressIndicator()));
    final c = conv!;
    final other = c['other'] as Map? ?? {};
    final ad = c['ad'] as Map?;
    final quick = c['role'] == 'buyer' ? _buyerQuick : _sellerQuick;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Row(children: [
          Avatar(other, size: 38),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(other['name'] ?? 'User', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              Text(
                typing ? 'typing…' : other['online'] == true ? 'Online' : 'Last seen ${timeAgo(other['lastSeen'])}',
                style: TextStyle(fontSize: 12, fontWeight: FontWeight.w500, color: typing || other['online'] == true ? const Color(0xFF16A34A) : AppColors.muted),
              ),
            ]),
          ),
        ]),
        actions: [IconButton(onPressed: _delete, icon: const Icon(Icons.delete_outline))],
      ),
      body: Column(children: [
        if (ad != null)
          Material(
            color: const Color(0xFFF8FAFC),
            child: InkWell(
              onTap: () => Navigator.push(context, MaterialPageRoute(builder: (_) => AdDetailScreen(id: ad['_id']))),
              child: Padding(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                child: Row(children: [
                  ClipRRect(borderRadius: BorderRadius.circular(6), child: NetImg((ad['images'] as List).isEmpty ? null : ad['images'][0], width: 44, height: 44)),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                      Text(ad['title'], maxLines: 1, overflow: TextOverflow.ellipsis),
                      Text(price(ad['price']), style: const TextStyle(fontWeight: FontWeight.w900)),
                    ]),
                  ),
                  if (ad['status'] != 'active') Text(ad['status'].toString().toUpperCase(), style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w800, color: AppColors.muted)),
                ]),
              ),
            ),
          ),
        const Divider(),
        Expanded(
          child: Container(
            color: const Color(0xFFF2F4F8),
            child: msgs.isEmpty
                ? const Center(child: Padding(padding: EdgeInsets.all(30), child: Text('Start the conversation. Never share OTPs or bank details.', textAlign: TextAlign.center, style: TextStyle(color: AppColors.muted))))
                : ListView.builder(
                    controller: scroll,
                    padding: const EdgeInsets.all(12),
                    itemCount: msgs.length + (typing ? 1 : 0),
                    itemBuilder: (_, i) {
                      if (i >= msgs.length) {
                        return const Align(alignment: Alignment.centerLeft, child: Card(child: Padding(padding: EdgeInsets.symmetric(horizontal: 14, vertical: 8), child: Text('•••'))));
                      }
                      return _bubble(msgs[i]);
                    },
                  ),
          ),
        ),
        Container(
          color: Colors.white,
          child: SafeArea(
            top: false,
            child: Column(children: [
              if (!offerMode)
                SizedBox(
                  height: 46,
                  child: ListView(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsets.fromLTRB(10, 8, 10, 0),
                    children: [
                      for (final q in quick)
                        Padding(padding: const EdgeInsets.only(right: 6), child: ActionChip(label: Text(q, style: const TextStyle(fontSize: 12)), onPressed: sending ? null : () => _send({'type': 'text', 'text': q}))),
                    ],
                  ),
                ),
              Padding(
                padding: const EdgeInsets.fromLTRB(6, 6, 8, 8),
                child: Row(children: [
                  IconButton(
                    tooltip: 'Make offer',
                    onPressed: () => setState(() {
                      offerMode = !offerMode;
                      text.clear();
                    }),
                    icon: Icon(Icons.currency_rupee, color: offerMode ? AppColors.accent : AppColors.brand),
                  ),
                  if (!offerMode) IconButton(onPressed: sending ? null : _sendImage, icon: const Icon(Icons.image_outlined, color: AppColors.brand)),
                  Expanded(
                    child: TextField(
                      controller: text,
                      onChanged: _onTyping,
                      keyboardType: offerMode ? TextInputType.number : TextInputType.multiline,
                      inputFormatters: offerMode ? [FilteringTextInputFormatter.digitsOnly] : null,
                      minLines: 1,
                      maxLines: 4,
                      decoration: InputDecoration(
                        hintText: offerMode ? 'Your offer (listed at ${price(ad?['price'])})' : 'Type a message',
                        border: OutlineInputBorder(borderRadius: BorderRadius.circular(24)),
                        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(24), borderSide: const BorderSide(color: AppColors.border)),
                        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
                      ),
                    ),
                  ),
                  const SizedBox(width: 6),
                  CircleAvatar(
                    radius: 23,
                    backgroundColor: AppColors.brand,
                    child: sending
                        ? const SizedBox(width: 20, height: 20, child: CircularProgressIndicator(strokeWidth: 2, color: Colors.white))
                        : IconButton(onPressed: _submit, icon: const Icon(Icons.send, color: Colors.white, size: 20)),
                  ),
                ]),
              ),
            ]),
          ),
        ),
      ]),
    );
  }

  Widget _bubble(Map m) {
    final mine = m['sender'].toString() == me;
    final fg = mine ? Colors.white : Colors.black87;
    Widget content;
    switch (m['type']) {
      case 'offer':
        content = Column(children: [
          Text(mine ? 'YOUR OFFER' : 'OFFER RECEIVED', style: TextStyle(fontSize: 10, color: fg.withValues(alpha: 0.7), fontWeight: FontWeight.w700)),
          Text(price(m['offerAmount']), style: TextStyle(fontSize: 20, fontWeight: FontWeight.w900, color: fg)),
        ]);
      case 'image':
        content = ClipRRect(borderRadius: BorderRadius.circular(8), child: ConstrainedBox(constraints: const BoxConstraints(maxHeight: 240, maxWidth: 220), child: NetImg(m['image'])));
      default:
        content = Text(m['text'] ?? '', style: TextStyle(color: fg, fontSize: 15));
    }
    return Align(
      alignment: mine ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.78),
        margin: const EdgeInsets.symmetric(vertical: 3),
        padding: const EdgeInsets.fromLTRB(12, 8, 12, 6),
        decoration: BoxDecoration(
          color: mine ? AppColors.brand : Colors.white,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(16),
            topRight: const Radius.circular(16),
            bottomLeft: Radius.circular(mine ? 16 : 4),
            bottomRight: Radius.circular(mine ? 4 : 16),
          ),
          boxShadow: const [BoxShadow(color: Color(0x11000000), blurRadius: 3, offset: Offset(0, 1))],
        ),
        child: Column(crossAxisAlignment: CrossAxisAlignment.end, mainAxisSize: MainAxisSize.min, children: [
          content,
          const SizedBox(height: 2),
          Row(mainAxisSize: MainAxisSize.min, children: [
            Text(clock(m['createdAt']), style: TextStyle(fontSize: 10, color: fg.withValues(alpha: 0.6))),
            if (mine) ...[
              const SizedBox(width: 3),
              Icon(m['readAt'] != null ? Icons.done_all : Icons.done, size: 14, color: m['readAt'] != null ? Colors.lightBlueAccent : fg.withValues(alpha: 0.6)),
            ],
          ]),
        ]),
      ),
    );
  }
}
