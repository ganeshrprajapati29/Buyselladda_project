import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Eye, Heart, MessageCircle, ShieldCheck } from 'lucide-react';
import api from '../lib/api';
import { formatDate, formatPrice, imgFallback, imgUrl } from '../lib/format';
import PackageCard from '../components/PackageCard';
import useCheckout from '../components/useCheckout';
import { Empty, PageLoader } from '../components/ui';

export default function SellFaster() {
  const { id } = useParams();
  const [ad, setAd] = useState(null);
  const [pk, setPk] = useState(null);
  const [error, setError] = useState('');
  const { buy, busy } = useCheckout();

  useEffect(() => {
    api.get(`/ads/${id}`).then(({ data }) => {
      if (!data.ad.isOwner) throw new Error('You can only promote your own ads');
      setAd(data.ad);
      return api.get('/packages', { params: { type: 'featured,boost,bundle', category: data.ad.category?._id } });
    }).then(({ data }) => setPk(data)).catch((e) => setError(e.message));
  }, [id]);

  if (error) return <Empty title="Cannot promote this ad" text={error} action={<Link to="/my-ads" className="btn-primary">My ads</Link>} />;
  if (!ad || !pk) return <PageLoader />;

  return (
    <div className="container-x max-w-6xl py-8">
      <h1 className="text-3xl font-black text-ink">Sell faster</h1>
      <p className="mt-1 text-slate-500">Choose a package to get more buyers for your ad.</p>
      <div className="card mt-5 flex flex-wrap items-center gap-4 p-4">
        <img src={imgUrl(ad.images?.[0])} onError={imgFallback} alt="" className="h-20 w-24 rounded-xl object-cover" />
        <div className="min-w-0 flex-1">
          <div className="truncate font-bold text-ink">{ad.title}</div>
          <div className="font-extrabold">{formatPrice(ad.price)}</div>
          <div className="text-xs text-slate-500">Posted {formatDate(ad.createdAt)}{ad.isFeatured && ad.featuredUntil ? ` · Featured till ${formatDate(ad.featuredUntil)}` : ''}</div>
        </div>
        <div className="flex gap-4 text-sm text-slate-600">
          <span className="flex items-center gap-1"><Eye className="h-4 w-4" />{ad.views}</span>
          <span className="flex items-center gap-1"><Heart className="h-4 w-4" />{ad.favoritesCount}</span>
          <span className="flex items-center gap-1"><MessageCircle className="h-4 w-4" />{ad.chatCount || 0}</span>
        </div>
      </div>
      {ad.status !== 'active' ? (
        <div className="card mt-6 p-6 text-center text-slate-600">Only live ads can be promoted. This ad is <b>{ad.status}</b>.</div>
      ) : (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {pk.packages.map((p) => <PackageCard key={p._id} pkg={p} gst={pk.gstPercent} onBuy={(x) => buy(x, { adId: ad._id })} busy={busy === p._id} />)}
        </div>
      )}
      <p className="mt-6 flex items-center justify-center gap-2 text-sm text-slate-500"><ShieldCheck className="h-5 w-5 text-leaf-500" />Secure payment · Invoice in Orders & Billing</p>
    </div>
  );
}
