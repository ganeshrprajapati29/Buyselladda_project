import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const PALETTES = {
  diwali: ['#ffb703', '#fb8500', '#ffd166', '#ff6a00', '#fff3b0'],
  holi: ['#ff006e', '#8338ec', '#3a86ff', '#ffbe0b', '#06d6a0', '#fb5607'],
  confetti: ['#0057e0', '#ff8201', '#0f9d32', '#ffd60a', '#ef476f'],
  snow: ['#ffffff', '#e0f2fe', '#dbeafe'],
  hearts: ['#ff4d6d', '#ff758f', '#c9184a', '#ffb3c1'],
  fireworks: ['#ffd60a', '#ff4d6d', '#4cc9f0', '#80ffdb', '#ff8201'],
  balloons: ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ff8201'],
};

// Lightweight canvas particle overlay (pointer-events: none, respects reduced motion)
function useParticles(ref, effect) {
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !effect) return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, raf = 0;
    const colors = PALETTES[effect] || PALETTES.confetti;
    const resize = () => { w = canvas.width = window.innerWidth; h = canvas.height = window.innerHeight; };
    resize();
    window.addEventListener('resize', resize);
    const rnd = (a, b) => a + Math.random() * (b - a);
    const count = effect === 'fireworks' ? 0 : effect === 'balloons' ? 14 : effect === 'hearts' ? 26 : 70;
    const make = (init) => ({
      x: rnd(0, w), y: init ? rnd(-h, h) : effect === 'balloons' || effect === 'hearts' ? h + 30 : -20,
      r: effect === 'snow' ? rnd(1.5, 4) : effect === 'balloons' ? rnd(16, 26) : effect === 'hearts' ? rnd(8, 14) : rnd(3, 7),
      vx: rnd(-0.6, 0.6), vy: effect === 'balloons' || effect === 'hearts' ? -rnd(0.6, 1.4) : rnd(0.8, 2.2),
      rot: rnd(0, Math.PI * 2), vr: rnd(-0.08, 0.08), c: colors[Math.floor(rnd(0, colors.length))], tw: rnd(0, Math.PI * 2),
    });
    let parts = Array.from({ length: count }, () => make(true));
    let sparks = [];
    let last = 0;
    const heart = (x, y, s) => { ctx.beginPath(); ctx.moveTo(x, y + s / 4); ctx.bezierCurveTo(x, y, x - s / 2, y, x - s / 2, y + s / 4); ctx.bezierCurveTo(x - s / 2, y + s / 2, x, y + s * 0.75, x, y + s); ctx.bezierCurveTo(x, y + s * 0.75, x + s / 2, y + s / 2, x + s / 2, y + s / 4); ctx.bezierCurveTo(x + s / 2, y, x, y, x, y + s / 4); ctx.fill(); };
    const start = performance.now();
    const loop = (t) => {
      ctx.clearRect(0, 0, w, h);
      // gentle fade-out after 25s so the page stays calm
      const alpha = Math.max(0.25, 1 - Math.max(0, (t - start - 25000) / 15000));
      ctx.globalAlpha = alpha;
      if (effect === 'fireworks' || effect === 'diwali') {
        if (t - last > (effect === 'diwali' ? 1600 : 900)) {
          last = t;
          const cx = rnd(w * 0.15, w * 0.85), cy = rnd(h * 0.1, h * 0.45), c = colors[Math.floor(rnd(0, colors.length))];
          for (let k = 0; k < 46; k++) { const a = (k / 46) * Math.PI * 2, sp = rnd(1.5, 4); sparks.push({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 1, c }); }
        }
        sparks = sparks.filter((s) => s.life > 0);
        for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.vy += 0.035; s.life -= 0.013; ctx.globalAlpha = Math.max(0, s.life) * alpha; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = alpha;
      }
      for (const p of parts) {
        p.x += p.vx + Math.sin(p.tw += 0.02) * 0.4; p.y += p.vy; p.rot += p.vr;
        if (p.y > h + 40 || p.y < -60) Object.assign(p, make(false));
        ctx.fillStyle = p.c;
        if (effect === 'snow' || effect === 'diwali') { ctx.beginPath(); ctx.arc(p.x, p.y, effect === 'diwali' ? p.r / 2 : p.r, 0, Math.PI * 2); ctx.fill(); }
        else if (effect === 'hearts') heart(p.x, p.y, p.r * 2);
        else if (effect === 'balloons') { ctx.beginPath(); ctx.ellipse(p.x, p.y, p.r * 0.8, p.r, 0, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.moveTo(p.x, p.y + p.r); ctx.lineTo(p.x + Math.sin(p.tw) * 6, p.y + p.r + 30); ctx.stroke(); }
        else if (effect === 'holi') { ctx.globalAlpha = 0.55 * alpha; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 2.2, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = alpha; }
        else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore(); }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', resize); };
  }, [ref, effect]);
}

export function FestivalOverlay() {
  const { settings } = useApp();
  const ref = useRef(null);
  const f = settings?.festival?.web ? settings.festival : null;
  useParticles(ref, f?.effect);
  if (!f) return null;
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[60]" />;
}

export function FestivalStrip() {
  const { settings } = useApp();
  const f = settings?.festival;
  if (!f?.web || !f.message) return null;
  const inner = <span className="inline-flex items-center gap-2"><span className="animate-bounce">✨</span>{f.message}<span className="animate-bounce">✨</span></span>;
  return (
    <div className="bg-gradient-to-r from-accent-500 via-amber-400 to-accent-500 bg-[length:200%_100%] py-1.5 text-center text-sm font-bold text-white animate-[shimmer_6s_linear_infinite]">
      {f.link ? <Link to={f.link} className="hover:underline">{inner}</Link> : inner}
    </div>
  );
}
