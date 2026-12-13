import 'dart:math';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/scheduler.dart';
import 'package:provider/provider.dart';
import '../core/links.dart';
import '../providers/app_provider.dart';

const _palettes = <String, List<Color>>{
  'diwali': [Color(0xFFFFB703), Color(0xFFFB8500), Color(0xFFFFD166), Color(0xFFFF6A00)],
  'holi': [Color(0xFFFF006E), Color(0xFF8338EC), Color(0xFF3A86FF), Color(0xFFFFBE0B), Color(0xFF06D6A0)],
  'confetti': [Color(0xFF0057E0), Color(0xFFFF8201), Color(0xFF0F9D32), Color(0xFFFFD60A), Color(0xFFEF476F)],
  'snow': [Colors.white, Color(0xFFE0F2FE)],
  'hearts': [Color(0xFFFF4D6D), Color(0xFFFF758F), Color(0xFFC9184A)],
  'fireworks': [Color(0xFFFFD60A), Color(0xFFFF4D6D), Color(0xFF4CC9F0), Color(0xFF80FFDB)],
  'balloons': [Color(0xFFEF476F), Color(0xFFFFD166), Color(0xFF06D6A0), Color(0xFF118AB2)],
};

class _P {
  double x, y, vx, vy, r, rot, vr;
  Color c;
  _P(this.x, this.y, this.vx, this.vy, this.r, this.rot, this.vr, this.c);
}

/// Full-screen festival particles (non-interactive) controlled from Admin > Appearance
class FestivalOverlay extends StatefulWidget {
  const FestivalOverlay({super.key});
  @override
  State<FestivalOverlay> createState() => _FestivalOverlayState();
}

class _FestivalOverlayState extends State<FestivalOverlay> with SingleTickerProviderStateMixin {
  late final Ticker _ticker;
  final _rnd = Random();
  List<_P> parts = [];
  String? effect;
  Size size = Size.zero;
  Duration elapsed = Duration.zero;

  @override
  void initState() {
    super.initState();
    _ticker = createTicker((d) { elapsed = d; _step(); })..start();
  }

  @override
  void dispose() {
    _ticker.dispose();
    super.dispose();
  }

  bool get _up => effect == 'balloons' || effect == 'hearts';

  _P _make(bool init) {
    final colors = _palettes[effect] ?? _palettes['confetti']!;
    final r = effect == 'snow' ? 1.5 + _rnd.nextDouble() * 2.5 : effect == 'balloons' ? 14 + _rnd.nextDouble() * 8 : effect == 'hearts' ? 7 + _rnd.nextDouble() * 5 : 3 + _rnd.nextDouble() * 3;
    return _P(_rnd.nextDouble() * size.width, init ? _rnd.nextDouble() * size.height : (_up ? size.height + 30 : -20), (_rnd.nextDouble() - .5) * 1.2,
        _up ? -(0.6 + _rnd.nextDouble()) : 0.8 + _rnd.nextDouble() * 1.6, r, _rnd.nextDouble() * 6, (_rnd.nextDouble() - .5) * .15, colors[_rnd.nextInt(colors.length)]);
  }

  void _step() {
    if (effect == null || size == Size.zero) return;
    if (parts.isEmpty) parts = List.generate(effect == 'balloons' ? 10 : effect == 'hearts' ? 18 : 45, (_) => _make(true));
    for (final p in parts) {
      p.x += p.vx; p.y += p.vy; p.rot += p.vr;
      if (p.y > size.height + 40 || p.y < -60) { final n = _make(false); p..x = n.x..y = n.y..vx = n.vx..vy = n.vy..c = n.c; }
    }
    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    final f = context.watch<AppProvider>().settings['festival'];
    final e = f is Map && f['app'] == true ? f['effect']?.toString() : null;
    if (e != effect) { effect = e; parts = []; }
    if (effect == null || effect == 'none') return const SizedBox.shrink();
    final fade = (1 - ((elapsed.inMilliseconds - 20000).clamp(0, 15000) / 15000)) * 0.8 + 0.2;
    return IgnorePointer(
      child: LayoutBuilder(builder: (_, c) {
        size = Size(c.maxWidth, c.maxHeight);
        return Opacity(opacity: fade, child: CustomPaint(size: size, painter: _Painter(parts, effect!)));
      }),
    );
  }
}

class _Painter extends CustomPainter {
  final List<_P> parts;
  final String effect;
  _Painter(this.parts, this.effect);
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint();
    for (final p in parts) {
      paint.color = effect == 'holi' ? p.c.withValues(alpha: .5) : p.c;
      if (effect == 'diwali' || effect == 'fireworks') {
        final tw = 0.5 + 0.5 * sin(p.rot * 3);
        paint.color = p.c.withValues(alpha: 0.35 + 0.65 * tw);
        canvas.drawCircle(Offset(p.x, p.y), p.r * 0.45, paint);
      } else if (effect == 'snow' || effect == 'holi') {
        canvas.drawCircle(Offset(p.x, p.y), effect == 'holi' ? p.r * 2 : p.r, paint);
      } else if (effect == 'balloons') {
        canvas.drawOval(Rect.fromCenter(center: Offset(p.x, p.y), width: p.r * 1.6, height: p.r * 2), paint);
        canvas.drawLine(Offset(p.x, p.y + p.r), Offset(p.x, p.y + p.r + 24), Paint()..color = Colors.black26);
      } else if (effect == 'hearts') {
        final s = p.r * 2;
        final path = Path()
          ..moveTo(p.x, p.y + s / 4)
          ..cubicTo(p.x, p.y, p.x - s / 2, p.y, p.x - s / 2, p.y + s / 4)
          ..cubicTo(p.x - s / 2, p.y + s / 2, p.x, p.y + s * .75, p.x, p.y + s)
          ..cubicTo(p.x, p.y + s * .75, p.x + s / 2, p.y + s / 2, p.x + s / 2, p.y + s / 4)
          ..cubicTo(p.x + s / 2, p.y, p.x, p.y, p.x, p.y + s / 4);
        canvas.drawPath(path, paint);
      } else {
        canvas.save();
        canvas.translate(p.x, p.y);
        canvas.rotate(p.rot);
        canvas.drawRect(Rect.fromCenter(center: Offset.zero, width: p.r * 2, height: p.r), paint);
        canvas.restore();
      }
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => true;
}

/// Greeting strip shown on the home screen during a festival
class FestivalStrip extends StatelessWidget {
  const FestivalStrip({super.key});
  @override
  Widget build(BuildContext context) {
    final f = context.watch<AppProvider>().settings['festival'];
    if (f is! Map || f['app'] != true || (f['message'] ?? '').toString().isEmpty) return const SizedBox.shrink();
    return GestureDetector(
      onTap: () => openLink(context, f['link']),
      child: Container(
        width: double.infinity,
        padding: const EdgeInsets.symmetric(vertical: 7, horizontal: 12),
        decoration: const BoxDecoration(gradient: LinearGradient(colors: [Color(0xFFFF8201), Color(0xFFFBBF24), Color(0xFFFF8201)])),
        child: Text('✨ ${f['message']} ✨', textAlign: TextAlign.center, style: const TextStyle(color: Colors.white, fontWeight: FontWeight.w800, fontSize: 13)),
      ),
    );
  }
}
