import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, FileText, Layers } from 'lucide-react';
import api from '../lib/api';
import { formatDate, formatPrice } from '../lib/format';
import { Empty, PageLoader } from '../components/ui';

export const ORDER_BADGE = { paid: 'bg-green-100 text-green-700', created: 'bg-amber-100 text-amber-700', failed: 'bg-red-100 text-red-700', refunded: 'bg-slate-200 text-slate-700', cancelled: 'bg-slate-100 text-slate-500' };
const STATUS_LABEL = { created: 'Payment pending', paid: 'Paid', failed: 'Failed', refunded: 'Refunded', cancelled: 'Cancelled' };

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [ents, setEnts] = useState([]);
  const [tab, setTab] = useState('orders');
  useEffect(() => {
    api.get('/payments/orders').then(({ data }) => setOrders(data.orders)).catch(() => setOrders([]));
    api.get('/payments/entitlements').then(({ data }) => setEnts(data.entitlements)).catch(() => {});
  }, []);
  if (!orders) return <PageLoader />;
  const activeCredits = ents.filter((e) => e.remaining > 0 && new Date(e.expiresAt) > new Date());
  const spent = orders.filter((o) => o.status === 'paid').reduce((n, o) => n + o.total, 0);

  return (
    <div className="container-x max-w-5xl py-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-black text-ink">Orders & Billing</h1><p className="text-sm text-slate-500">Your purchases, invoices and ad credits</p></div>
        <Link to="/packages" className="btn-accent">Buy packages</Link>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="card p-4"><div className="text-sm text-slate-500">Total orders</div><div className="text-2xl font-black">{orders.length}</div></div>
        <div className="card p-4"><div className="text-sm text-slate-500">Amount paid</div><div className="text-2xl font-black">{formatPrice(spent)}</div></div>
        <div className="card p-4"><div className="text-sm text-slate-500">Extra ads left</div><div className="text-2xl font-black">{activeCredits.reduce((n, e) => n + e.remaining, 0)}</div></div>
      </div>
      <div className="mt-6 flex gap-2">
        {[['orders', 'Orders'], ['credits', 'Ad credits']].map(([v, l]) => <button key={v} onClick={() => setTab(v)} className={`chip px-4 py-2 font-semibold ${tab === v ? 'border-brand-900 bg-brand-900 text-white' : ''}`}>{l}</button>)}
      </div>
      {tab === 'orders' ? (
        !orders.length ? <Empty icon={CreditCard} title="No orders yet" text="Promote your ads to sell faster." action={<Link to="/packages" className="btn-primary">See packages</Link>} /> : (
          <div className="card mt-4 divide-y divide-slate-100">
            {orders.map((o) => (
              <Link key={o._id} to={`/orders/${o._id}`} className="flex flex-wrap items-center gap-3 p-4 hover:bg-slate-50">
                <div className="rounded-xl bg-brand-50 p-2.5 text-brand-900"><FileText className="h-5 w-5" /></div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-ink">{o.packageSnapshot?.name}</div>
                  <div className="truncate text-xs text-slate-500">#{o.orderNo} · {formatDate(o.createdAt)}{o.ad ? ` · ${o.ad.title}` : o.category ? ` · ${o.category.name}` : ''}</div>
                </div>
                <span className={`badge ${ORDER_BADGE[o.status]}`}>{STATUS_LABEL[o.status]}</span>
                <div className="w-24 text-right font-extrabold">{formatPrice(o.total)}</div>
              </Link>
            ))}
          </div>
        )
      ) : (
        !ents.length ? <Empty icon={Layers} title="No ad credits" text="Buy an Extra Ads pack to post more ads." action={<Link to="/packages?tab=ad_slots" className="btn-primary">Buy extra ads</Link>} /> : (
          <div className="card mt-4 divide-y divide-slate-100">
            {ents.map((e) => {
              const live = e.remaining > 0 && new Date(e.expiresAt) > new Date();
              return (
                <div key={e._id} className="flex items-center gap-3 p-4">
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-ink">{e.name}</div>
                    <div className="text-xs text-slate-500">{e.categories?.length ? e.categories.map((c) => c.name).join(', ') : 'Any category'} · expires {formatDate(e.expiresAt)}</div>
                  </div>
                  <div className="text-right"><div className="font-extrabold">{e.remaining} / {e.total}</div><div className={`text-xs font-semibold ${live ? 'text-green-600' : 'text-slate-400'}`}>{live ? 'Active' : 'Used / expired'}</div></div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}
