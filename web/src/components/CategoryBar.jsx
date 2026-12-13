import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronDown, ChevronRight, LayoutGrid, Plus } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { imgFallback, imgUrl } from '../lib/format';
import { CATEGORY_TONES, CategoryIcon } from './ui';

// OLX/Amazon style mega menu: categories with photos on the left, the hovered category's sub categories on the right
export default function CategoryBar() {
  const { categories } = useApp();
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(null);
  const closeT = useRef(null);

  useEffect(() => { if (open && !active && categories[0]) setActive(categories[0]); }, [open, active, categories]);
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [open]);
  if (!categories.length) return null;

  const show = () => { clearTimeout(closeT.current); setOpen(true); };
  const hide = () => { closeT.current = setTimeout(() => setOpen(false), 150); };
  const close = () => setOpen(false);
  const c = active || categories[0];

  return (
    <div className="relative hidden border-t border-slate-100 md:block" onMouseLeave={hide} onMouseEnter={() => open && show()}>
      <div className="container-x flex items-center gap-1 overflow-x-auto py-1.5 text-sm scrollbar-none">
        <button onMouseEnter={show} onClick={() => (open ? close() : show())} aria-expanded={open}
          className={`mr-2 flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 font-bold uppercase tracking-wide transition ${open ? 'bg-brand-900 text-white' : 'text-ink hover:bg-slate-100'}`}>
          <LayoutGrid className="h-4 w-4" />All categories<ChevronDown className={`h-4 w-4 transition ${open ? 'rotate-180' : ''}`} />
        </button>
        {categories.slice(0, 8).map((x) => (
          <Link key={x._id} to={`/category/${x.slug}`} className="shrink-0 rounded-full px-3 py-1.5 text-slate-700 transition hover:bg-brand-50 hover:text-brand-900">{x.name}</Link>
        ))}
      </div>

      {open && (
        <>
          <div className="fixed inset-0 top-[var(--hdr,0px)] -z-10" onClick={close} />
          <div className="absolute inset-x-0 top-full z-50">
            <div className="container-x">
              <div className="fade-up mt-1 flex max-h-[72vh] overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_30px_60px_-20px_rgba(11,27,63,0.35)]">
                {/* Left: main categories */}
                <ul className="w-72 shrink-0 overflow-y-auto border-r border-slate-100 bg-slate-50/70 p-2">
                  {categories.map((x) => {
                    const on = x._id === c._id;
                    return (
                      <li key={x._id}>
                        <Link to={`/category/${x.slug}`} onMouseEnter={() => setActive(x)} onFocus={() => setActive(x)} onClick={close}
                          className={`group flex items-center gap-3 rounded-2xl p-2 pr-3 transition ${on ? 'bg-white shadow-sm ring-1 ring-slate-200' : 'hover:bg-white/80'}`}>
                          <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl">
                            {x.image ? <img src={imgUrl(x.image)} onError={imgFallback} alt="" className="h-full w-full object-cover" />
                              : <span className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${CATEGORY_TONES[x.icon] || 'from-slate-100 to-slate-200'}`}><CategoryIcon icon={x.icon} className="h-5 w-5" /></span>}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className={`block truncate text-sm font-bold ${on ? 'text-brand-900' : 'text-ink'}`}>{x.name}</span>
                            <span className="block text-[11px] text-slate-500">{x.adCount || 0} ads{x.children.length ? ` · ${x.children.length} types` : ''}</span>
                          </span>
                          <ChevronRight className={`h-4 w-4 transition ${on ? 'translate-x-0.5 text-brand-900' : 'text-slate-300'}`} />
                        </Link>
                      </li>
                    );
                  })}
                </ul>

                {/* Right: selected category */}
                <div key={c._id} className="fade-up min-w-0 flex-1 overflow-y-auto">
                  <div className="relative h-36 overflow-hidden">
                    {c.image ? <img src={imgUrl(c.image)} onError={imgFallback} alt="" className="absolute inset-0 h-full w-full object-cover" /> : <div className="absolute inset-0 bg-gradient-to-r from-brand-700 to-brand-900" />}
                    <div className="absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/60 to-transparent" />
                    <div className="relative flex h-full items-end justify-between gap-4 p-6 text-white">
                      <div className="flex items-center gap-3">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/95 text-brand-900 shadow"><CategoryIcon icon={c.icon} className="h-6 w-6" /></span>
                        <div><div className="text-2xl font-black leading-tight">{c.name}</div><div className="text-sm text-white/80">{c.adCount || 0} live ads near you</div></div>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <Link to={`/category/${c.slug}`} onClick={close} className="btn bg-white px-4 py-2 text-brand-900 hover:bg-brand-50">View all <ArrowRight className="h-4 w-4" /></Link>
                        <Link to="/post" onClick={close} className="btn-accent px-4 py-2"><Plus className="h-4 w-4" />Sell</Link>
                      </div>
                    </div>
                  </div>
                  <div className="p-5">
                    {c.children.length ? (
                      <>
                        <div className="mb-3 text-xs font-bold uppercase tracking-[0.15em] text-slate-400">Browse {c.name}</div>
                        <div className="grid grid-cols-2 gap-2 lg:grid-cols-3">
                          {c.children.map((s) => (
                            <Link key={s._id} to={`/category/${s.slug}`} onClick={close}
                              className="group flex items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-700 transition hover:-translate-y-0.5 hover:border-brand-900 hover:bg-brand-50 hover:text-brand-900 hover:shadow-sm">
                              <span className="truncate">{s.name}</span><ChevronRight className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-brand-900" />
                            </Link>
                          ))}
                        </div>
                      </>
                    ) : (
                      <div className="flex items-center justify-between gap-4 rounded-2xl bg-slate-50 p-5">
                        <p className="text-sm text-slate-600">See every {c.name.toLowerCase()} listing — filter by brand, year, fuel, price and more.</p>
                        <Link to={`/category/${c.slug}`} onClick={close} className="btn-primary shrink-0 px-5">Browse {c.name}</Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
