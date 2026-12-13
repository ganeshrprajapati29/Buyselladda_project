import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronUp, Menu } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { imgUrl } from '../lib/format';
import { playStoreUrl } from '../lib/links';
import { CategoryIcon } from './ui';

// 3D icon of a category (uploaded from admin), falls back to the line icon
export function CatIcon({ c, className = 'h-8 w-8' }) {
  const [bad, setBad] = useState(false);
  if (c?.iconImage && !bad) return <img src={imgUrl(c.iconImage)} onError={() => setBad(true)} alt="" loading="lazy" className={`${className} object-contain`} />;
  return <span className={`${className} flex items-center justify-center text-brand-500`}><CategoryIcon icon={c?.icon} className="h-3/4 w-3/4" /></span>;
}

// QR code for the Play Store link set in admin (static image until the generator loads)
export function AppQr({ className = 'h-28 w-28' }) {
  const { settings } = useApp();
  const url = playStoreUrl(settings);
  const [src, setSrc] = useState('/play-qr.png');
  useEffect(() => {
    let live = true;
    import('qrcode').then((q) => q.toDataURL(url, { width: 320, margin: 1, color: { dark: '#0b1b3f', light: '#ffffff' } })).then((d) => live && setSrc(d)).catch(() => {});
    return () => { live = false; };
  }, [url]);
  return <a href={url} target="_blank" rel="noreferrer" aria-label="Get the app on Google Play"><img src={src} alt="Scan to download the BuySellAdda app" className={className} /></a>;
}

// OLX style "All categories" mega menu: every category with its icon and sub categories in columns
export default function CategoryBar() {
  const { categories } = useApp();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && setOpen(false);
    const out = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener('keydown', k);
    document.addEventListener('mousedown', out);
    return () => { document.removeEventListener('keydown', k); document.removeEventListener('mousedown', out); };
  }, [open]);
  if (!categories.length) return null;
  const close = () => setOpen(false);

  // quick links: first sub categories people browse most, like OLX
  const quick = categories.slice(0, 8);

  return (
    <div ref={ref} className="relative hidden border-t border-slate-100 md:block">
      <div className="container-x flex items-center gap-2 overflow-x-auto py-2.5 text-sm scrollbar-none">
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
          className={`mr-1 flex shrink-0 items-center gap-2 rounded-full px-5 py-2 font-bold uppercase tracking-wide text-white shadow-sm transition ${open ? 'bg-brand-900' : 'bg-brand-500 hover:bg-brand-700'}`}>
          <Menu className="h-4 w-4" />All categories
        </button>
        {quick.map((x) => (
          <Link key={x._id} to={`/category/${x.slug}`} onClick={close}
            className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-1.5 text-slate-700 transition hover:border-brand-500 hover:text-brand-500">{x.name}</Link>
        ))}
      </div>

      {open && (
        <div className="absolute inset-x-0 top-full z-50">
          <div className="container-x relative">
            <button onClick={close} aria-label="Close categories" className="absolute -top-1 left-[4.5rem] z-10 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-brand-500 bg-white text-brand-500 shadow">
              <ChevronUp className="h-4 w-4" />
            </button>
            <div className="fade-up relative mt-1 max-h-[75vh] overflow-y-auto rounded-3xl border border-slate-200 bg-white px-6 pb-6 pt-4 shadow-[0_30px_60px_-20px_rgba(11,27,63,0.35)] lg:px-10">
              <div className="columns-2 gap-10 lg:columns-3 xl:columns-4">
                {categories.map((c) => (
                  <div key={c._id} className="mb-2 break-inside-avoid border-b border-slate-200 pb-4 pt-4">
                    <Link to={`/category/${c.slug}`} onClick={close} className="group mb-3 flex items-center gap-3">
                      <CatIcon c={c} className="h-9 w-9 transition group-hover:scale-110" />
                      <span className="font-bold text-ink group-hover:text-brand-500">{c.name}</span>
                    </Link>
                    <ul className="space-y-2 pl-1">
                      {c.children.map((s) => (
                        <li key={s._id}><Link to={`/category/${s.slug}`} onClick={close} className="text-[15px] text-slate-700 transition hover:text-brand-500 hover:underline">{s.name}</Link></li>
                      ))}
                      {!c.children.length && <li><Link to={`/category/${c.slug}`} onClick={close} className="text-[15px] text-slate-700 hover:text-brand-500 hover:underline">All in {c.name}</Link></li>}
                    </ul>
                  </div>
                ))}
                <div className="mb-2 mt-4 break-inside-avoid">
                  <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-4 shadow-sm ring-1 ring-slate-200">
                    <AppQr className="h-24 w-24 shrink-0 rounded-lg" />
                    <div className="text-lg font-bold leading-snug text-ink">Download<br />the BuySellAdda App</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
