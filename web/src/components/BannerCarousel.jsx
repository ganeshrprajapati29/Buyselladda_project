import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import api from '../lib/api';
import { imgFallback, imgUrl } from '../lib/format';

const cache = {};
async function loadBanners(placement) {
  cache[placement] ||= api.get('/banners', { params: { placement, platform: 'web' } }).then(({ data }) => data.banners).catch(() => []);
  return cache[placement];
}
const track = (b) => api.post(`/banners/${b._id}/click`).catch(() => {});

function BannerLink({ b, children, className }) {
  if (!b.link) return <div className={className}>{children}</div>;
  if (/^https?:\/\//.test(b.link)) return <a href={b.link} target="_blank" rel="noreferrer" onClick={() => track(b)} className={className}>{children}</a>;
  return <Link to={b.link} onClick={() => track(b)} className={className}>{children}</Link>;
}

function Slide({ b, active, aspect }) {
  const anim = b.animation || 'slide';
  const base = 'absolute inset-0 transition-all duration-700 ease-out';
  const state = active
    ? 'opacity-100 translate-x-0 scale-100'
    : anim === 'slide' ? 'opacity-0 translate-x-8 pointer-events-none' : anim === 'zoom' ? 'opacity-0 scale-110 pointer-events-none' : 'opacity-0 pointer-events-none';
  return (
    <BannerLink b={b} className={`${base} ${state} block overflow-hidden`}>
      <picture>
        {b.mobileImage && <source media="(max-width: 640px)" srcSet={imgUrl(b.mobileImage)} />}
        <img src={imgUrl(b.image)} onError={imgFallback} alt={b.title || 'Banner'} className={`h-full w-full object-cover ${anim === 'kenburns' && active ? 'animate-[kenburns_8s_ease-out_forwards]' : ''}`} />
      </picture>
      {(b.title || b.subtitle || b.buttonText) && (
        <div className="absolute inset-0 flex items-center bg-gradient-to-r from-black/55 via-black/20 to-transparent p-6 sm:p-10">
          <div className={`max-w-lg text-white transition-all delay-200 duration-700 ${active ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'}`}>
            {b.title && <h2 className="text-2xl font-black leading-tight drop-shadow sm:text-4xl">{b.title}</h2>}
            {b.subtitle && <p className="mt-2 text-sm text-white/90 sm:text-base">{b.subtitle}</p>}
            {b.buttonText && <span className="btn-accent mt-4 px-5">{b.buttonText}</span>}
          </div>
        </div>
      )}
      {b.isSponsored && <span className="absolute right-3 top-3 rounded bg-black/55 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">Sponsored</span>}
      <span className="sr-only">{aspect}</span>
    </BannerLink>
  );
}

/*
 * Admin-controlled carousel for a placement (home_hero, home_middle, home_bottom, listing_top, ad_detail).
 * Renders nothing when there are no banners (or `fallback` when given).
 */
export default function BannerCarousel({ placement, aspect = 'aspect-[3/1] sm:aspect-[4/1]', className = '', fallback = null, rounded = 'rounded-3xl' }) {
  const [items, setItems] = useState(null);
  const [i, setI] = useState(0);
  const hover = useRef(false);
  useEffect(() => { let alive = true; loadBanners(placement).then((b) => alive && setItems(b)); return () => { alive = false; }; }, [placement]);
  useEffect(() => {
    if (!items || items.length < 2) return;
    const t = setInterval(() => { if (!hover.current) setI((x) => (x + 1) % items.length); }, 5000);
    return () => clearInterval(t);
  }, [items]);

  if (items === null) return placement === 'home_hero' ? <div className={`${aspect} animate-pulse ${rounded} bg-slate-200 ${className}`} /> : null;
  if (!items.length) return fallback;
  return (
    <div className={`group relative overflow-hidden ${rounded} bg-slate-100 shadow-lg shadow-brand-900/10 ${aspect} ${className}`} onMouseEnter={() => { hover.current = true; }} onMouseLeave={() => { hover.current = false; }}>
      {items.map((b, k) => <Slide key={b._id} b={b} active={k === i} aspect={aspect} />)}
      {items.length > 1 && (
        <>
          <button onClick={() => setI((i - 1 + items.length) % items.length)} className="absolute left-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-2 opacity-0 shadow transition group-hover:opacity-100" aria-label="Previous"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => setI((i + 1) % items.length)} className="absolute right-3 top-1/2 z-10 -translate-y-1/2 rounded-full bg-white/90 p-2 opacity-0 shadow transition group-hover:opacity-100" aria-label="Next"><ChevronRight className="h-5 w-5" /></button>
          <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5">
            {items.map((x, k) => <button key={x._id} onClick={() => setI(k)} aria-label={`Banner ${k + 1}`} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-6 bg-white' : 'w-1.5 bg-white/60'}`} />)}
          </div>
        </>
      )}
    </div>
  );
}

// Popup banner shown once per session
export function BannerPopup() {
  const [b, setB] = useState(null);
  useEffect(() => {
    try { if (sessionStorage.getItem('bsa_popup_seen')) return; } catch { /* ignore */ }
    const t = setTimeout(() => loadBanners('popup').then((list) => { if (list[0]) setB(list[0]); }), 2500);
    return () => clearTimeout(t);
  }, []);
  if (!b) return null;
  const close = () => { try { sessionStorage.setItem('bsa_popup_seen', '1'); } catch { /* ignore */ } setB(null); };
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={close}>
      <div className="fade-up relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <button onClick={close} className="absolute right-3 top-3 z-10 rounded-full bg-white/90 p-1.5 shadow" aria-label="Close"><X className="h-5 w-5" /></button>
        <div onClick={close}><BannerLink b={b} className="block"><img src={imgUrl(b.mobileImage || b.image)} onError={imgFallback} alt={b.title} className="w-full object-cover" /></BannerLink></div>
        {(b.title || b.buttonText) && (
          <div className="p-5 text-center">
            {b.title && <h3 className="text-xl font-black text-ink">{b.title}</h3>}
            {b.subtitle && <p className="mt-1 text-sm text-slate-500">{b.subtitle}</p>}
            {b.buttonText && <div onClick={close}><BannerLink b={b} className="btn-accent mt-4 px-6">{b.buttonText}</BannerLink></div>}
          </div>
        )}
      </div>
    </div>
  );
}
