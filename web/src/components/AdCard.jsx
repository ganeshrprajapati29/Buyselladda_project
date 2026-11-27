import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useState } from 'react';
import api from '../lib/api';
import { formatPrice, imgFallback, imgUrl, timeAgo } from '../lib/format';
import { useAuth } from '../context/AuthContext';

export default function AdCard({ ad, onUnfavorite, list = false }) {
  const { user, setUser, requireAuth } = useAuth();
  const [fav, setFav] = useState(() => !!user?.favorites?.some((f) => String(f) === String(ad._id)));

  const toggle = (e) => {
    e.preventDefault();
    e.stopPropagation();
    requireAuth(async () => {
      try {
        const { data } = await api.post(`/users/me/favorites/${ad._id}`);
        setFav(data.isFavorite);
        setUser((u) => ({ ...u, favorites: data.isFavorite ? [...(u.favorites || []), ad._id] : (u.favorites || []).filter((f) => String(f) !== String(ad._id)) }));
        if (!data.isFavorite) onUnfavorite?.(ad._id);
      } catch (err) {
        toast.error(err.message);
      }
    });
  };

  return (
    <Link
      to={`/item/${ad._id}`}
      className={`group relative flex overflow-hidden rounded-xl border bg-white transition hover:shadow-lg ${ad.isFeatured ? 'border-accent-400' : 'border-slate-200'} ${list ? 'flex-row' : 'flex-col'}`}
    >
      <div className={`relative shrink-0 overflow-hidden bg-slate-100 ${list ? 'h-36 w-40 sm:w-56' : 'aspect-[4/3] w-full'}`}>
        <img onError={imgFallback} src={imgUrl(ad.images?.[0])} alt={ad.title} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        {ad.isFeatured && <span className="absolute left-2 top-2 rounded bg-accent-500 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white shadow">Featured</span>}
        {ad.status === 'sold' && <span className="absolute inset-0 flex items-center justify-center bg-black/40 text-lg font-black uppercase text-white">Sold</span>}
      </div>
      <button onClick={toggle} className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-md hover:scale-110" aria-label="Favourite">
        <Heart className={`h-5 w-5 ${fav ? 'fill-red-500 text-red-500' : 'text-slate-700'}`} />
      </button>
      <div className="flex min-w-0 flex-1 flex-col p-3">
        <div className="text-lg font-extrabold text-slate-900">{formatPrice(ad.price)}</div>
        <div className="mt-0.5 line-clamp-2 text-sm text-slate-600">{ad.title}</div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-2 text-[11px] uppercase text-slate-500">
          <span className="truncate">{ad.location?.city}{ad.location?.state ? `, ${ad.location.state}` : ''}</span>
          <span className="shrink-0">{timeAgo(ad.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}

export function AdCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="aspect-[4/3] bg-slate-200" />
      <div className="space-y-2 p-3">
        <div className="h-5 w-1/2 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-3 w-2/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}
