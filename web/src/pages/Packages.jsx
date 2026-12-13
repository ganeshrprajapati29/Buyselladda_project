import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowRight, Crown, ShieldCheck } from 'lucide-react';
import api from '../lib/api';
import { formatPrice, imgFallback, imgUrl } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import PackageCard from '../components/PackageCard';
import useCheckout from '../components/useCheckout';
import { Modal, PageLoader, Spinner } from '../components/ui';

const TABS = [['promote', 'Promote an ad'], ['ad_slots', 'Post more ads']];

export default function Packages() {
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'ad_slots' ? 'ad_slots' : 'promote';
  const { user, requireAuth } = useAuth();
  const { categories } = useApp();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [pickFor, setPickFor] = useState(null);
  const [myAds, setMyAds] = useState(null);
  const [category, setCategory] = useState(params.get('category') || '');
  const { buy, busy } = useCheckout();

  useEffect(() => { api.get('/packages').then(({ data: d }) => setData(d)).catch(() => setData({ packages: [], gstPercent: 18 })); }, []);

  if (!data) return <PageLoader />;
  const list = data.packages.filter((p) => (tab === 'ad_slots' ? p.type === 'ad_slots' : p.type !== 'ad_slots'));

  const onBuy = (pkg) => requireAuth(async () => {
    if (pkg.type === 'ad_slots') return buy(pkg, { categoryId: category || undefined });
    setPickFor(pkg);
    if (!myAds) {
      try { const { data: d } = await api.get('/ads/mine/list', { params: { active: 'true' } }); setMyAds(d.ads); } catch { setMyAds([]); }
    }
  });

  return (
    <div className="container-x py-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink via-brand-700 to-brand-900 px-6 py-10 text-white sm:px-10">
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-accent-500/40 blur-3xl" />
        <div className="relative max-w-2xl">
          <div className="badge mb-3 bg-white/15 text-white"><Crown className="h-3.5 w-3.5 text-amber-300" />BuySellAdda Premium</div>
          <h1 className="text-3xl font-black sm:text-4xl">Sell faster. Reach more buyers.</h1>
          <p className="mt-2 text-blue-100">Featured ads get up to 10x more views. Boost keeps your ad on top, and business packs let you post more.</p>
        </div>
      </div>

      <div className="mt-6 flex gap-2">
        {TABS.map(([v, l]) => <button key={v} onClick={() => setParams(v === 'promote' ? {} : { tab: v })} className={`chip px-4 py-2 font-semibold ${tab === v ? 'border-brand-900 bg-brand-900 text-white' : ''}`}>{l}</button>)}
      </div>

      {tab === 'ad_slots' && (
        <div className="card mt-4 flex flex-wrap items-center gap-3 p-4 text-sm">
          <span className="font-semibold">Use extra ads in:</span>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input w-auto">
            <option value="">Any category</option>
            {categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
          <span className="text-slate-500">You get free ads every month in each category. Packs let you post more.</span>
        </div>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((p) => <PackageCard key={p._id} pkg={p} gst={data.gstPercent} onBuy={onBuy} busy={busy === p._id} cta={p.type === 'ad_slots' ? 'Buy pack' : 'Choose ad & buy'} />)}
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-slate-500">
        <span className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-leaf-500" />100% secure payments via Razorpay</span>
        <span>UPI • Cards • Net banking • Wallets</span>
        {user && <Link to="/orders" className="font-semibold text-brand-900 hover:underline">View my orders</Link>}
      </div>

      <Modal open={!!pickFor} onClose={() => setPickFor(null)} title={`Choose an ad for ${pickFor?.name || ''}`} size="max-w-lg">
        {myAds === null ? <div className="flex justify-center py-8"><Spinner /></div> : !myAds.length ? (
          <div className="py-6 text-center">
            <p className="text-slate-600">You don't have any live ads yet.</p>
            <button onClick={() => navigate('/post')} className="btn-primary mt-4">Post an ad</button>
          </div>
        ) : (
          <div className="space-y-2">
            {myAds.map((ad) => (
              <button key={ad._id} onClick={() => { const p = pickFor; setPickFor(null); buy(p, { adId: ad._id }); }} className="flex w-full items-center gap-3 rounded-xl border border-slate-200 p-3 text-left hover:border-brand-500 hover:bg-brand-50">
                <img src={imgUrl(ad.images?.[0])} onError={imgFallback} alt="" className="h-14 w-16 rounded-lg object-cover" />
                <div className="min-w-0 flex-1"><div className="truncate font-semibold">{ad.title}</div><div className="text-sm font-bold">{formatPrice(ad.price)}</div></div>
                <ArrowRight className="h-4 w-4 text-slate-400" />
              </button>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
