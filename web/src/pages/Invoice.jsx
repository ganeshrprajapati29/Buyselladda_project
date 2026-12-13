import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Printer } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../lib/api';
import { payOrder } from '../lib/checkout';
import { formatDate, formatPrice } from '../lib/format';
import { useAuth } from '../context/AuthContext';
import { Empty, Logo, PageLoader, Spinner } from '../components/ui';
import { ORDER_BADGE } from './Orders';

export default function Invoice() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api.get(`/payments/orders/${id}`).then(({ data: d }) => setData(d)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <Empty title="Order not found" text={error} action={<Link to="/orders" className="btn-primary">My orders</Link>} />;
  if (!data) return <PageLoader />;
  const { order: o, settings: s, checkout } = data;

  const payNow = async () => {
    setBusy(true);
    try { await payOrder({ order: o, checkout }); toast.success('Payment successful'); load(); } catch (e) { if (e.message !== 'cancelled') toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="container-x max-w-3xl py-6">
      {params.get('success') && o.status === 'paid' && (
        <div className="no-print mb-5 flex items-center gap-3 rounded-2xl bg-green-50 p-4 text-green-800">
          <CheckCircle2 className="h-7 w-7" />
          <div><div className="font-bold">Payment successful!</div><div className="text-sm">{o.packageSnapshot?.name} is now active{o.ad ? ' on your ad' : ''}.</div></div>
        </div>
      )}
      <div className="no-print mb-4 flex items-center justify-between">
        <Link to="/orders" className="text-sm font-semibold text-brand-900 hover:underline">← All orders</Link>
        <div className="flex gap-2">
          {o.status === 'created' && <button onClick={payNow} disabled={busy} className="btn-accent">{busy ? <Spinner /> : `Pay ${formatPrice(o.total)}`}</button>}
          <button onClick={() => window.print()} className="btn-outline"><Printer className="h-4 w-4" />Print / PDF</button>
        </div>
      </div>
      <div className="card p-6 sm:p-10">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-6">
          <div><Logo /><div className="mt-2 text-sm text-slate-500">{s.businessName}{s.gstin ? ` · GSTIN ${s.gstin}` : ''}</div>{s.address && <div className="text-sm text-slate-500">{s.address}</div>}</div>
          <div className="text-right">
            <div className="text-2xl font-black text-ink">{o.status === 'paid' ? 'TAX INVOICE' : 'ORDER'}</div>
            <div className="text-sm text-slate-500">#{o.orderNo}</div>
            <div className="text-sm text-slate-500">{formatDate(o.paidAt || o.createdAt)}</div>
            <span className={`badge mt-2 ${ORDER_BADGE[o.status]}`}>{o.status}</span>
          </div>
        </div>
        <div className="grid gap-4 py-6 text-sm sm:grid-cols-2">
          <div><div className="text-xs font-bold uppercase text-slate-400">Billed to</div><div className="font-semibold">{user?.name}</div><div className="text-slate-500">{user?.email || (user?.phone ? `+91 ${user.phone}` : '')}</div></div>
          <div className="sm:text-right"><div className="text-xs font-bold uppercase text-slate-400">Payment</div><div className="font-semibold capitalize">{o.gateway === 'test' ? 'Test mode' : o.gateway}</div>{o.paymentId && <div className="text-slate-500">Ref {o.paymentId}</div>}</div>
        </div>
        <table className="w-full text-sm">
          <thead><tr className="border-y border-slate-100 text-left text-xs uppercase text-slate-400"><th className="py-2">Item</th><th className="py-2 text-right">Amount</th></tr></thead>
          <tbody>
            <tr><td className="py-3"><div className="font-semibold">{o.packageSnapshot?.name}</div><div className="text-xs text-slate-500">{o.ad ? `Ad: ${o.ad.title}` : 'Ad credits'} · {o.packageSnapshot?.durationDays} days</div></td><td className="py-3 text-right">{formatPrice(o.amount)}</td></tr>
            <tr className="border-t border-slate-100"><td className="py-2 text-slate-500">GST ({s.gstPercent}%)</td><td className="py-2 text-right">{formatPrice(o.tax)}</td></tr>
            <tr className="border-t-2 border-slate-200"><td className="py-3 text-base font-black">Total</td><td className="py-3 text-right text-base font-black">{formatPrice(o.total)}</td></tr>
          </tbody>
        </table>
        <p className="mt-8 text-center text-xs text-slate-400">This is a computer generated invoice. Thank you for choosing BuySellAdda.</p>
      </div>
    </div>
  );
}
