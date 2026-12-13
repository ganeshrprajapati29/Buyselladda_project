import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Camera, Heart, MapPin, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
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
        else toast.success('Added to favourites');
      } catch (err) {
        toast.error(err.message);
      }
    });
  };

  const photos = ad.images?.length || 0;
  return (
    <Link
      to={`/item/${ad._id}`}
      className={`card card-hover group relative flex overflow-hidden ${ad.isFeatured ? 'ring-2 ring-accent-400/70' : ''} ${list ? 'flex-row' : 'flex-col'}`}
    >
      <div className={`relative shrink-0 overflow-hidden bg-slate-100 ${list ? 'h-40 w-44 sm:w-64' : 'aspect-[4/3] w-full'}`}>
        <img src={imgUrl(ad.images?.[0])} onError={imgFallback} alt={ad.title} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        <div className="absolute left-2 top-2 flex flex-col items-start gap-1">
          {ad.isFeatured && <span className="badge bg-gradient-to-r from-accent-500 to-amber-400 text-white shadow"><Zap className="h-3 w-3" />Featured</span>}
          {ad.isUrgent && <span className="badge bg-red-600 text-white shadow">Urgent</span>}
        </div>
        {photos > 1 && <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-semibold text-white"><Camera className="h-3 w-3" />{photos}</span>}
        {ad.status === 'sold' && <span className="absolute inset-0 flex items-center justify-center bg-black/45 text-lg font-black uppercase tracking-widest text-white">Sold</span>}
      </div>
      <button onClick={toggle} className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-md transition hover:scale-110" aria-label="Favourite">
        <Heart className={`h-[18px] w-[18px] ${fav ? 'fill-red-500 text-red-500' : 'text-slate-700'}`} />
      </button>
      <div className="flex min-w-0 flex-1 flex-col p-3.5">
        <div className="text-lg font-extrabold tracking-tight text-ink">{formatPrice(ad.price)}</div>
        <div className="mt-0.5 line-clamp-2 text-sm leading-snug text-slate-600">{ad.title}</div>
        <div className="mt-auto flex items-center justify-between gap-2 pt-3 text-[11px] font-medium uppercase text-slate-500">
          <span className="flex min-w-0 items-center gap-1 truncate"><MapPin className="h-3 w-3 shrink-0" />{ad.location?.city}{ad.location?.state ? `, ${ad.location.state}` : ''}</span>
          <span className="shrink-0">{timeAgo(ad.createdAt)}</span>
        </div>
      </div>
    </Link>
  );
}

export function AdCardSkeleton() {
  return (
    <div className="card animate-pulse overflow-hidden">
      <div className="aspect-[4/3] bg-slate-200" />
      <div className="space-y-2 p-3.5">
        <div className="h-5 w-1/2 rounded bg-slate-200" />
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-3 w-2/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}
