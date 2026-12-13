import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { BookmarkPlus, ChevronRight, LayoutGrid, List, SearchX, SlidersHorizontal, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import BannerCarousel from '../components/BannerCarousel';
import api from '../lib/api';
import { useApp } from '../context/AppContext';
import AdCard, { AdCardSkeleton } from '../components/AdCard';
import { Empty } from '../components/ui';

const SORTS = [
  ['newest', 'Date Published'],
  ['price_asc', 'Price: Low to High'],
  ['price_desc', 'Price: High to Low'],
  ['popular', 'Most viewed'],
  ['latest', 'Recently boosted'],
];

export default function Listing() {
  const { slug } = useParams();
  const [params, setParams] = useSearchParams();
  const { categories, findCategory, location } = useApp();
  const { requireAuth } = useAuth();
  const [data, setData] = useState({ ads: [], total: 0, pages: 0 });
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState('grid');
  const [showFilters, setShowFilters] = useState(false);
  const [price, setPrice] = useState({ min: params.get('minPrice') || '', max: params.get('maxPrice') || '' });

  const found = slug ? findCategory(slug) : null;
  const cat = found?.category;
  const root = found ? found.parent || found.category : null;
  const fields = useMemo(() => {
    if (!found) return [];
    const f = [...(root?.fields || []), ...(found.parent ? cat.fields || [] : [])];
    return f.filter((x) => x.type === 'select' && x.filterable !== false);
  }, [found, root, cat]);

  const city = params.get('city') ?? location?.city ?? '';
  const page = Number(params.get('page') || 1);
  const key = `${slug}|${params.toString()}|${city}`;

  useEffect(() => {
    let alive = true;
    setLoading(true);
    const q = Object.fromEntries(params.entries());
    if (slug) q.category = slug;
    if (city) q.city = city; else delete q.city;
    api.get('/ads', { params: { ...q, limit: 24 } })
      .then(({ data: d }) => alive && setData(d))
      .catch(() => alive && setData({ ads: [], total: 0, pages: 0 }))
      .finally(() => alive && setLoading(false));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const update = (k, v) => {
    const sp = new URLSearchParams(params);
    if (v === '' || v === null || v === undefined) sp.delete(k); else sp.set(k, v);
    if (k !== 'page') sp.delete('page');
    setParams(sp);
  };

  const applyPrice = (e) => {
    e.preventDefault();
    const sp = new URLSearchParams(params);
    price.min ? sp.set('minPrice', price.min) : sp.delete('minPrice');
    price.max ? sp.set('maxPrice', price.max) : sp.delete('maxPrice');
    sp.delete('page');
    setParams(sp);
  };

  const q = params.get('q');
  const title = q ? `"${q}"` : cat ? cat.name : 'All ads';

  const filters = (
    <div className="space-y-6">
      <div>
        <h4 className="mb-2 text-sm font-bold uppercase text-slate-900">Categories</h4>
        <ul className="space-y-1 text-sm">
          <li><Link to={`/ads${q ? `?q=${encodeURIComponent(q)}` : ''}`} className={!slug ? 'font-bold text-brand-500' : 'text-slate-600 hover:text-brand-500'}>All categories</Link></li>
          {(root ? [root] : categories).map((c) => (
            <li key={c._id}>
              <Link to={`/category/${c.slug}${q ? `?q=${encodeURIComponent(q)}` : ''}`} className={c.slug === slug ? 'font-bold text-brand-500' : 'text-slate-700 hover:text-brand-500'}>{c.name}</Link>
              {root && (
                <ul className="ml-3 mt-1 space-y-1 border-l border-slate-200 pl-3">
                  {c.children.map((s) => (
                    <li key={s._id}><Link to={`/category/${s.slug}`} className={s.slug === slug ? 'font-bold text-brand-500' : 'text-slate-600 hover:text-brand-500'}>{s.name}</Link></li>
                  ))}
                </ul>
              )}
            </li>
          ))}
        </ul>
      </div>
      <form onSubmit={applyPrice}>
        <h4 className="mb-2 text-sm font-bold uppercase text-slate-900">Budget</h4>
        <div className="flex items-center gap-2">
          <input inputMode="numeric" value={price.min} onChange={(e) => setPrice({ ...price, min: e.target.value.replace(/\D/g, '') })} placeholder="Min" className="input" />
          <span className="text-slate-400">-</span>
          <input inputMode="numeric" value={price.max} onChange={(e) => setPrice({ ...price, max: e.target.value.replace(/\D/g, '') })} placeholder="Max" className="input" />
        </div>
        <button className="btn-primary mt-2 w-full py-2">Apply</button>
      </form>
      <div>
        <h4 className="mb-2 text-sm font-bold uppercase text-slate-900">Posted</h4>
        <div className="flex flex-wrap gap-2">
          {[['', 'Any time'], ['1', '24 hours'], ['7', '7 days'], ['30', '30 days']].map(([v, l]) => (
            <button key={v} onClick={() => update('postedWithin', v)} className={`chip ${(params.get('postedWithin') || '') === v ? 'border-brand-900 bg-brand-900 text-white' : ''}`}>{l}</button>
          ))}
        </div>
        <label className="mt-3 flex items-center gap-2 text-sm"><input type="checkbox" checked={params.get('featured') === 'true'} onChange={(e) => update('featured', e.target.checked ? 'true' : '')} className="h-4 w-4 accent-brand-900" />Featured ads only</label>
      </div>
      {(!root || root.slug !== 'jobs') && (
        <div>
          <h4 className="mb-2 text-sm font-bold uppercase text-slate-900">Condition</h4>
          <div className="flex flex-wrap gap-2">
            {[['', 'Any'], ['new', 'New'], ['used', 'Used']].map(([v, l]) => (
              <button key={v} onClick={() => update('condition', v)} className={`chip ${(params.get('condition') || '') === v ? 'border-brand-900 bg-brand-900 text-white' : ''}`}>{l}</button>
            ))}
          </div>
        </div>
      )}
      {fields.map((f) => (
        <div key={f.key}>
          <h4 className="mb-2 text-sm font-bold uppercase text-slate-900">{f.label}</h4>
          <div className="flex flex-wrap gap-2">
            {f.options.map((o) => {
              const active = params.get(`attr_${f.key}`) === o;
              return <button key={o} onClick={() => update(`attr_${f.key}`, active ? '' : o)} className={`chip ${active ? 'border-brand-900 bg-brand-900 text-white' : ''}`}>{o}</button>;
            })}
          </div>
        </div>
      ))}
    </div>
  );

  const saveSearch = () => requireAuth(async () => {
    const p = Object.fromEntries(params.entries());
    if (slug) p.category = slug;
    if (city) p.city = city;
    try {
      await api.post('/saved-searches', { label: `${q || cat?.name || 'All ads'}${city ? ` in ${city}` : ''}`, params: p });
      toast.success('Search saved. Find it under Saved searches.');
    } catch (e) { toast.error(e.message); }
  });

  const activeChips = [...params.entries()].filter(([k]) => !['page', 'sort', 'q'].includes(k));

  return (
    <div className="container-x py-5">
      <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-slate-500">
        <Link to="/" className="hover:underline">Home</Link>
        {found?.parent && (<><ChevronRight className="h-3 w-3" /><Link to={`/category/${found.parent.slug}`} className="hover:underline">{found.parent.name}</Link></>)}
        {cat && (<><ChevronRight className="h-3 w-3" /><span>{cat.name}</span></>)}
        {city && (<><ChevronRight className="h-3 w-3" /><span>{city}</span></>)}
      </nav>
      <h1 className="mb-4 text-xl font-bold text-slate-900 sm:text-2xl">
        {title} {city && <span className="font-normal text-slate-500">in {city}</span>}
        <span className="ml-2 text-sm font-normal text-slate-500">({data.total.toLocaleString('en-IN')} ads)</span>
      </h1>

      <BannerCarousel placement="listing_top" className="mb-5" rounded="rounded-2xl" aspect="aspect-[4/1] sm:aspect-[6/1]" />
      <div className="flex gap-6">
        <aside className="hidden w-64 shrink-0 lg:block"><div className="card sticky top-32 p-4">{filters}</div></aside>

        <div className="min-w-0 flex-1">
          <div className="mb-4 flex flex-wrap items-center gap-2">
            <button onClick={() => setShowFilters(true)} className="chip lg:hidden"><SlidersHorizontal className="h-4 w-4" />Filters</button>
            {activeChips.map(([k, v]) => (
              <button key={k} onClick={() => update(k, '')} className="chip border-brand-500 bg-brand-50 text-brand-900">
                {k.replace('attr_', '').replace(/([A-Z])/g, ' $1').replace('_', ' ')}: {v}<X className="h-3.5 w-3.5" />
              </button>
            ))}
            <div className="ml-auto flex items-center gap-2">
              <button onClick={saveSearch} className="chip font-semibold text-brand-900"><BookmarkPlus className="h-4 w-4" /><span className="hidden sm:inline">Save search</span></button>
              <select value={params.get('sort') || 'newest'} onChange={(e) => update('sort', e.target.value)} className="input w-auto py-2">
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
              <button onClick={() => setView('grid')} className={`hidden rounded-lg p-2 sm:block ${view === 'grid' ? 'bg-brand-900 text-white' : 'hover:bg-slate-100'}`} aria-label="Grid view"><LayoutGrid className="h-5 w-5" /></button>
              <button onClick={() => setView('list')} className={`hidden rounded-lg p-2 sm:block ${view === 'list' ? 'bg-brand-900 text-white' : 'hover:bg-slate-100'}`} aria-label="List view"><List className="h-5 w-5" /></button>
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3">{Array.from({ length: 9 }).map((_, i) => <AdCardSkeleton key={i} />)}</div>
          ) : data.ads.length ? (
            <div className={view === 'grid' ? 'grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3' : 'flex flex-col gap-3'}>
              {data.ads.map((ad) => <AdCard key={ad._id} ad={ad} list={view === 'list'} />)}
            </div>
          ) : (
            <Empty icon={SearchX} title="Oops... we didn't find anything that matches this search" text="Try searching for something more general, change the filters or check for spelling mistakes" />
          )}

          {data.pages > 1 && (
            <div className="mt-8 flex flex-wrap justify-center gap-2">
              {Array.from({ length: data.pages }, (_, i) => i + 1).filter((p) => p === 1 || p === data.pages || Math.abs(p - page) <= 2).map((p, i, arr) => (
                <span key={p} className="flex items-center gap-2">
                  {i > 0 && p - arr[i - 1] > 1 && <span className="text-slate-400">…</span>}
                  <button onClick={() => { update('page', p); window.scrollTo(0, 0); }} className={`h-10 min-w-10 rounded-lg px-3 text-sm font-semibold ${p === page ? 'bg-brand-900 text-white' : 'border border-slate-300 bg-white hover:border-brand-500'}`}>{p}</button>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      {showFilters && (
        <div className="fixed inset-0 z-50 flex bg-black/40 lg:hidden" onClick={() => setShowFilters(false)}>
          <div className="ml-auto h-full w-80 max-w-[90%] overflow-y-auto bg-white p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold">Filters</h3>
              <button onClick={() => setShowFilters(false)} aria-label="Close"><X className="h-5 w-5" /></button>
            </div>
            {filters}
          </div>
        </div>
      )}
    </div>
  );
}
