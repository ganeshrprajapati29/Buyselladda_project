import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, Heart, MessageCircle, MoreVertical, PackageOpen, Rocket, Zap } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { formatDate, formatPrice, timeAgo, imgFallback, imgUrl } from '../lib/format';
import { Empty, PageLoader } from '../components/ui';

const TABS = [['', 'All ads'], ['active', 'Active'], ['pending', 'Under review'], ['sold', 'Sold'], ['inactive', 'Inactive'], ['rejected', 'Rejected'], ['expired', 'Expired']];
const BADGE = {
  active: 'bg-green-100 text-green-700', pending: 'bg-amber-100 text-amber-700', sold: 'bg-slate-200 text-slate-700',
  inactive: 'bg-slate-100 text-slate-500', rejected: 'bg-red-100 text-red-700', expired: 'bg-orange-100 text-orange-700',
};

export default function MyAds() {
  const [ads, setAds] = useState(null);
  const [tab, setTab] = useState('');
  const [menu, setMenu] = useState(null);
  const navigate = useNavigate();

  const load = () => api.get('/ads/mine/list').then(({ data }) => setAds(data.ads)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const close = () => setMenu(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  if (!ads) return <PageLoader />;
  const list = tab ? ads.filter((a) => a.status === tab) : ads;

  const setStatus = async (ad, status) => {
    try {
      const { data } = await api.patch(`/ads/${ad._id}/status`, { status });
      setAds(ads.map((a) => (a._id === ad._id ? { ...a, ...data.ad } : a)));
      toast.success(status === 'sold' ? 'Marked as sold' : status === 'inactive' ? 'Ad deactivated' : 'Ad republished');
    } catch (e) { toast.error(e.message); }
  };

  const remove = async (ad) => {
    if (!window.confirm('Delete this ad permanently?')) return;
    try {
      await api.delete(`/ads/${ad._id}`);
      setAds(ads.filter((a) => a._id !== ad._id));
      toast.success('Ad deleted');
    } catch (e) { toast.error(e.message); }
  };

  return (
    <div className="container-x py-6">
      <h1 className="mb-4 text-2xl font-black">My Ads</h1>
      <div className="mb-5 flex gap-2 overflow-x-auto scrollbar-none">
        {TABS.map(([v, l]) => {
          const n = v ? ads.filter((a) => a.status === v).length : ads.length;
          return <button key={v} onClick={() => setTab(v)} className={`chip shrink-0 ${tab === v ? 'border-brand-900 bg-brand-900 text-white' : ''}`}>{l} ({n})</button>;
        })}
      </div>

      {!list.length ? (
        <Empty icon={PackageOpen} title={ads.length ? 'No ads here' : "You haven't listed anything yet"} text="Let go of what you don't use anymore." action={<Link to="/post" className="btn-primary px-6">Start selling</Link>} />
      ) : (
        <div className="space-y-3">
          {list.map((ad) => (
            <div key={ad._id} className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
              <Link to={`/item/${ad._id}`} className="flex min-w-0 flex-1 items-center gap-4">
                <img onError={imgFallback} src={imgUrl(ad.images?.[0])} alt="" className="h-20 w-24 shrink-0 rounded-lg object-cover" />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded px-2 py-0.5 text-[11px] font-bold uppercase ${BADGE[ad.status]}`}>{ad.status === 'pending' ? 'Under review' : ad.status}</span>
                    {ad.isFeatured && <span className="rounded bg-accent-500 px-2 py-0.5 text-[11px] font-bold uppercase text-white">Featured</span>}
                  </div>
                  <div className="mt-1 truncate font-semibold">{ad.title}</div>
                  <div className="text-sm font-bold">{formatPrice(ad.price)}</div>
                  <div className="text-xs text-slate-500">Posted {formatDate(ad.createdAt)} · {ad.category?.name}</div>
                  {ad.status === 'rejected' && ad.rejectReason && <div className="mt-1 text-xs text-red-600">Reason: {ad.rejectReason}</div>}
                  {ad.isFeatured && ad.featuredUntil && <div className="mt-1 text-xs font-semibold text-accent-600">Featured till {formatDate(ad.featuredUntil)}</div>}
                  {ad.boost?.remaining > 0 && <div className="mt-1 flex items-center gap-1 text-xs font-semibold text-brand-900"><Rocket className="h-3 w-3" />{ad.boost.remaining} auto boosts left · last boosted {timeAgo(ad.bumpedAt)}</div>}
                </div>
              </Link>
              <div className="flex items-center gap-4 text-xs text-slate-600">
                <span className="flex items-center gap-1"><Eye className="h-4 w-4" />{ad.views}</span>
                <span className="flex items-center gap-1"><Heart className="h-4 w-4" />{ad.favoritesCount}</span>
                <span className="flex items-center gap-1"><MessageCircle className="h-4 w-4" />{ad.chatCount}</span>
              </div>
              <div className="flex items-center gap-2">
                {ad.status === 'active' && <button onClick={() => navigate(`/sell-faster/${ad._id}`)} className="btn-accent px-3 py-2 text-xs"><Zap className="h-4 w-4" />Sell faster</button>}
                {ad.status === 'active' && <button onClick={() => setStatus(ad, 'sold')} className="btn-outline px-3 py-1.5 text-xs">Mark as sold</button>}
                {['inactive', 'expired'].includes(ad.status) && <button onClick={() => setStatus(ad, 'active')} className="btn-primary px-3 py-2 text-xs">Republish</button>}
                <div className="relative">
                  <button onClick={(e) => { e.stopPropagation(); setMenu(menu === ad._id ? null : ad._id); }} className="rounded-full p-2 hover:bg-slate-100" aria-label="More"><MoreVertical className="h-5 w-5" /></button>
                  {menu === ad._id && (
                    <div className="absolute right-0 z-10 mt-1 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white text-sm shadow-xl">
                      {ad.status !== 'sold' && <Link to={`/edit/${ad._id}`} className="block px-4 py-2.5 hover:bg-slate-50">Edit</Link>}
                      {ad.status === 'active' && <button onClick={() => setStatus(ad, 'inactive')} className="block w-full px-4 py-2.5 text-left hover:bg-slate-50">Deactivate</button>}
                      <button onClick={() => remove(ad)} className="block w-full px-4 py-2.5 text-left text-red-600 hover:bg-red-50">Delete</button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
