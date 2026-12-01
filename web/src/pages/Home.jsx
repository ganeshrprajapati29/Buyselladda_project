import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../lib/api';
import { imgFallback, imgUrl } from '../lib/format';
import { useApp } from '../context/AppContext';
import AdCard, { AdCardSkeleton } from '../components/AdCard';
import { CategoryIcon, Spinner } from '../components/ui';

function Banners() {
  const [banners, setBanners] = useState([]);
  const [i, setI] = useState(0);
  useEffect(() => { api.get('/banners').then(({ data }) => setBanners(data.banners)).catch(() => {}); }, []);
  useEffect(() => {
    if (banners.length < 2) return;
    const t = setInterval(() => setI((x) => (x + 1) % banners.length), 5000);
    return () => clearInterval(t);
  }, [banners.length]);

  if (!banners.length) {
    return (
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-brand-700 via-brand-900 to-brand-500 px-6 py-10 text-white sm:px-10 sm:py-14">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-accent-500/40 blur-2xl" />
        <div className="absolute -bottom-16 right-40 h-48 w-48 rounded-full bg-leaf-500/40 blur-2xl" />
        <div className="absolute right-10 top-1/2 hidden -translate-y-1/2 rotate-3 rounded-3xl bg-white p-5 shadow-2xl md:block"><img src="/logo-icon.png" alt="" className="h-32 w-auto lg:h-40" /></div>
        <div className="relative max-w-xl">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-bold uppercase tracking-widest">Buy <span className="text-accent-400">•</span> Sell <span className="text-green-300">•</span> Connect</div>
          <h1 className="text-3xl font-black leading-tight sm:text-4xl">Har Deal, Ek Nayi Shuruaat</h1>
          <p className="mt-3 text-sm text-blue-50 sm:text-base">Buy & sell cars, mobiles, bikes, properties, jobs and more right in your neighbourhood. Post your ad for free in under 2 minutes.</p>
          <Link to="/post" className="btn-accent mt-6 px-6 py-3">Start selling</Link>
        </div>
      </div>
    );
  }
  const b = banners[i];
  const Img = <img onError={imgFallback} src={imgUrl(b.image)} alt={b.title} className="aspect-[3/1] w-full rounded-2xl object-cover sm:aspect-[4/1]" />;
  return (
    <div className="relative">
      {b.link ? <a href={b.link}>{Img}</a> : Img}
      {banners.length > 1 && (
        <>
          <button onClick={() => setI((i - 1 + banners.length) % banners.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow" aria-label="Previous"><ChevronLeft className="h-5 w-5" /></button>
          <button onClick={() => setI((i + 1) % banners.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/90 p-2 shadow" aria-label="Next"><ChevronRight className="h-5 w-5" /></button>
          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5">
            {banners.map((x, k) => <span key={x._id} className={`h-1.5 rounded-full transition-all ${k === i ? 'w-5 bg-white' : 'w-1.5 bg-white/60'}`} />)}
          </div>
        </>
      )}
    </div>
  );
}

export default function Home() {
  const { categories, location } = useApp();
  const [ads, setAds] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [more, setMore] = useState(false);

  const load = useCallback(async (p) => {
    const params = { page: p, limit: 20 };
    if (location?.city) params.city = location.city;
    const { data } = await api.get('/ads', { params });
    setAds((prev) => (p === 1 ? data.ads : [...prev, ...data.ads]));
    setPages(data.pages);
    setPage(p);
  }, [location]);

  useEffect(() => {
    setLoading(true);
    load(1).catch(() => {}).finally(() => setLoading(false));
  }, [load]);

  const loadMore = () => {
    setMore(true);
    load(page + 1).catch(() => {}).finally(() => setMore(false));
  };

  return (
    <div className="container-x py-5">
      <Banners />

      <section className="mt-8">
        <h2 className="mb-4 text-xl font-bold text-slate-900">Browse categories</h2>
        <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 lg:grid-cols-12">
          {categories.map((c) => (
            <Link key={c._id} to={`/category/${c.slug}`} className="group flex flex-col items-center gap-2 text-center">
              <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-brand-900 shadow-sm ring-1 ring-slate-200 transition group-hover:bg-brand-900 group-hover:text-white">
                <CategoryIcon icon={c.icon} className="h-7 w-7" />
              </span>
              <span className="text-xs font-medium leading-tight text-slate-700">{c.name}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-4 text-xl font-bold text-slate-900">
          Fresh recommendations{location?.city ? <span className="font-normal text-slate-500"> in {location.city}</span> : ''}
        </h2>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {loading ? Array.from({ length: 8 }).map((_, i) => <AdCardSkeleton key={i} />) : ads.map((ad) => <AdCard key={ad._id} ad={ad} />)}
        </div>
        {!loading && !ads.length && (
          <div className="card mt-2 p-10 text-center text-slate-500">
            No ads {location?.city ? `in ${location.city} ` : ''}yet. <Link to="/post" className="font-semibold text-brand-500 underline">Be the first to post!</Link>
          </div>
        )}
        {page < pages && (
          <div className="mt-8 text-center">
            <button onClick={loadMore} disabled={more} className="btn-outline px-10">{more ? <Spinner /> : 'Load more'}</button>
          </div>
        )}
      </section>
    </div>
  );
}
