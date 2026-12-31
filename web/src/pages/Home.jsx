import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BadgeCheck, ChevronLeft, ChevronRight, Crown, MessageCircle, ShieldCheck, Smartphone, Sparkles, Zap } from 'lucide-react';
import api from '../lib/api';
import BannerCarousel from '../components/BannerCarousel';
import PlayBadge from '../components/PlayBadge';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import AdCard, { AdCardSkeleton } from '../components/AdCard';
import { Spinner } from '../components/ui';
import { CatIcon } from '../components/CategoryBar';

function StaticHero() {
  return (
    <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-700 via-brand-900 to-brand-500 px-6 py-10 text-white sm:px-10 sm:py-14">
      <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-accent-500/40 blur-2xl" />
      <div className="absolute -bottom-16 right-40 h-48 w-48 rounded-full bg-leaf-500/40 blur-2xl" />
      <div className="relative max-w-xl reveal">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest">Buy <span className="text-accent-400">•</span> Sell <span className="text-green-300">•</span> Connect</div>
        <h1 className="text-3xl font-black leading-tight sm:text-5xl">Har Deal, Ek Nayi Shuruaat</h1>
        <p className="mt-3 text-sm text-blue-50 sm:text-base">Buy & sell cars, mobiles, bikes, property, jobs and more right in your neighbourhood.</p>
        <Link to="/post" className="btn-accent mt-6 px-6 py-3">Start selling free</Link>
      </div>
    </div>
  );
}

function Rail({ title, icon: Icon, ads, more }) {
  const ref = useRef(null);
  if (!ads?.length) return null;
  const scroll = (d) => ref.current?.scrollBy({ left: d * ref.current.clientWidth * 0.8, behavior: 'smooth' });
  return (
    <section className="mt-10">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="section-title flex items-center gap-2">{Icon && <Icon className="h-6 w-6 text-accent-500" />}{title}</h2>
        <div className="flex items-center gap-2">
          {more && <Link to={more} className="text-sm font-bold text-brand-900 hover:underline">View all</Link>}
          <button onClick={() => scroll(-1)} className="hidden rounded-full border border-slate-200 bg-white p-2 hover:bg-slate-50 sm:block" aria-label="Scroll left"><ChevronLeft className="h-4 w-4" /></button>
          <button onClick={() => scroll(1)} className="hidden rounded-full border border-slate-200 bg-white p-2 hover:bg-slate-50 sm:block" aria-label="Scroll right"><ChevronRight className="h-4 w-4" /></button>
        </div>
      </div>
      <div ref={ref} className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 scrollbar-none">
        {ads.map((ad) => <div key={ad._id} className="w-[220px] shrink-0 snap-start sm:w-[250px]"><AdCard ad={ad} /></div>)}
      </div>
    </section>
  );
}

export default function Home() {
  const { categories, location, recent } = useApp();
  const { requireAuth } = useAuth();
  const navigate = useNavigate();
  const [ads, setAds] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);
  const [scope, setScope] = useState('all');
  const locParams = location?.city ? { city: location.city, ...(location.state ? { state: location.state } : {}), nearby: 1 } : {};

  const load = useCallback(async (p) => {
    const params = { page: p, limit: 20, sort: 'latest' };
    const { data } = await api.get('/ads', { params: { ...params, ...locParams } });
    if (p === 1) setScope(data.scope || 'all');
    setAds((prev) => (p === 1 ? data.ads : [...prev, ...data.ads]));
    setPages(data.pages);
    setPage(p);
  }, [location]);

  useEffect(() => {
    setLoading(true);
    load(1).catch(() => {}).finally(() => setLoading(false));
    api.get('/ads', { params: { featured: 'true', limit: 12, ...locParams } }).then(({ data }) => setFeatured(data.ads)).catch(() => {});
  }, [load, location]);

  return (
    <div className="container-x py-6">
      <BannerCarousel placement="home_hero" fallback={<StaticHero />} />

      <section className="mt-10">
        <div className="mb-4 flex items-end justify-between">
          <h2 className="section-title">Explore categories</h2>
          <span className="text-sm text-slate-500">{categories.reduce((n, c) => n + (c.adCount || 0), 0).toLocaleString('en-IN')} live ads</span>
        </div>
        {/* OLX style: 3D icon on a soft tile, name below */}
        <div className="grid grid-cols-4 gap-x-2 gap-y-5 sm:grid-cols-6 lg:grid-cols-8">
          {categories.map((c, k) => (
            <Link key={c._id} to={`/category/${c.slug}`} style={{ animationDelay: `${k * 35}ms` }} className="reveal group flex flex-col items-center text-center">
              <span className="flex aspect-square w-full max-w-[140px] items-center justify-center rounded-2xl bg-slate-100/80 transition duration-300 group-hover:-translate-y-1 group-hover:bg-brand-50 group-hover:shadow-[0_14px_30px_-12px_rgba(11,27,63,0.35)]">
                <CatIcon c={c} className="h-3/5 w-3/5 drop-shadow-sm transition duration-300 group-hover:scale-110" />
              </span>
              <span className="mt-2 line-clamp-2 max-w-[140px] text-xs font-medium leading-tight text-ink sm:text-sm">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <Rail title="Featured listings" icon={Sparkles} ads={featured} more="/ads?featured=true" />

      <BannerCarousel placement="home_middle" className="mt-10" aspect="aspect-[3/1] sm:aspect-[5/1]" />

      <section className="mt-10 grid gap-4 md:grid-cols-3">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-brand-700 to-brand-900 p-6 text-white md:col-span-2">
          <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-accent-500/40 blur-2xl" />
          <div className="relative">
            <div className="badge mb-3 bg-white/15 text-white"><Crown className="h-3.5 w-3.5 text-amber-300" />Premium</div>
            <h3 className="text-2xl font-black sm:text-3xl">Sell up to 10x faster</h3>
            <p className="mt-2 max-w-lg text-sm text-blue-100">Feature your ad at the top of search results, boost it like a fresh ad every day, or post more ads with business packs.</p>
            <div className="mt-5 flex flex-wrap gap-3">
              <button onClick={() => requireAuth(() => navigate('/my-ads'))} className="btn-accent px-5">Promote my ad</button>
              <Link to="/packages" className="btn bg-white/15 px-5 text-white hover:bg-white/25">View packages</Link>
            </div>
          </div>
        </div>
        <div className="card flex flex-col justify-center gap-4 p-6">
          {[[ShieldCheck, 'Verified sellers', 'Phone verified accounts & reporting'], [MessageCircle, 'Chat & make offers', 'Negotiate safely inside the app'], [BadgeCheck, 'Secure payments', 'UPI, cards & net banking for packages']].map(([I, t, d]) => (
            <div key={t} className="flex items-start gap-3">
              <span className="rounded-xl bg-brand-50 p-2.5 text-brand-900"><I className="h-5 w-5" /></span>
              <div><div className="font-bold text-ink">{t}</div><div className="text-sm text-slate-500">{d}</div></div>
            </div>
          ))}
        </div>
      </section>

      {recent.length > 0 && <Rail title="Recently viewed" ads={recent} />}

      <section className="mt-10">
        <h2 className="section-title mb-1">Fresh recommendations{location?.city && scope !== 'all' ? <span className="font-medium text-slate-500"> in {scope === 'city' ? location.city : location.state}</span> : ''}</h2>
        {location?.city && scope !== 'city' && !loading
          ? <p className="mb-4 text-sm text-slate-500">No ads in {location.city} yet, showing ads from {scope === 'state' ? location.state : 'all over India'}.</p>
          : <div className="mb-3" />}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {loading ? Array.from({ length: 8 }).map((_, i) => <AdCardSkeleton key={i} />) : ads.map((ad) => <AdCard key={ad._id} ad={ad} />)}
        </div>
        {!loading && !ads.length && (
          <div className="card mt-2 p-10 text-center text-slate-500">
            No ads {location?.city ? `in ${location.city} ` : ''}yet. <Link to="/post" className="font-semibold text-brand-900 underline">Be the first to post!</Link>
          </div>
        )}
        {page < pages && (
          <div className="mt-8 text-center">
            <button onClick={() => { setMore(true); load(page + 1).catch(() => {}).finally(() => setMore(false)); }} disabled={more} className="btn-outline px-10">{more ? <Spinner /> : 'Load more'}</button>
          </div>
        )}
      </section>

      <BannerCarousel placement="home_bottom" className="mt-12" aspect="aspect-[3/1] sm:aspect-[5/1]" />

      <section className="mt-12 overflow-hidden rounded-3xl bg-gradient-to-r from-leaf-600 to-leaf-500 p-6 text-white sm:p-10">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row">
          <div>
            <div className="badge mb-2 bg-white/20 text-white"><Smartphone className="h-3.5 w-3.5" />Mobile app</div>
            <h3 className="text-2xl font-black sm:text-3xl">Try the BuySellAdda app</h3>
            <p className="mt-1 text-sm text-green-50">Post ads in seconds with your camera, chat on the go and get instant alerts.</p>
          </div>
          <div className="flex items-center gap-4 rounded-2xl bg-white/10 p-4">
            <img src="/logo-icon.png" alt="" className="h-16 w-auto rounded-xl bg-white p-2" />
            <div className="text-sm"><div className="font-bold">Available on Android</div><div className="mb-2 text-green-50">Free download from Google Play</div><PlayBadge /></div>
          </div>
        </div>
      </section>
    </div>
  );
}

