import { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Lock, XCircle } from 'lucide-react';
import api from '../lib/api';
import { payOrder } from '../lib/checkout';
import { formatPrice } from '../lib/format';
import { Logo, PageLoader, Spinner } from '../components/ui';

// Hosted payment page opened by the mobile app: /pay/:id?t=<token>
export default function Pay() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const t = params.get('t') || '';
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api.get(`/payments/orders/${id}`, { params: { t } }).then(({ data: d }) => setData(d)).catch((e) => setError(e.message));
  useEffect(() => { load(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const pay = async () => {
    setBusy(true);
    setError('');
    try { await payOrder({ order: data.order, checkout: data.checkout, token: t }); await load(); } catch (e) { if (e.message !== 'cancelled') setError(e.message); } finally { setBusy(false); }
  };

  if (!data && !error) return <PageLoader />;
  const o = data?.order;
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-50 to-white p-4">
      <div className="card w-full max-w-md p-7 text-center">
        <div className="flex justify-center"><Logo /></div>
        {!o ? <p className="mt-6 text-red-600">{error || 'Order not found'}</p> : o.status === 'paid' ? (
          <div className="mt-6">
            <CheckCircle2 className="mx-auto h-16 w-16 text-green-500" />
            <h1 className="mt-3 text-xl font-black">Payment successful</h1>
            <p className="mt-1 text-sm text-slate-500">{o.packageSnapshot?.name} is active. You can now return to the BuySellAdda app.</p>
          </div>
        ) : o.status !== 'created' ? (
          <div className="mt-6"><XCircle className="mx-auto h-16 w-16 text-red-500" /><h1 className="mt-3 text-xl font-black">Order {o.status}</h1><p className="text-sm text-slate-500">Please start a new purchase from the app.</p></div>
        ) : (
          <>
            <h1 className="mt-6 text-lg font-bold text-ink">{o.packageSnapshot?.name}</h1>
            {o.ad && <p className="text-sm text-slate-500">{o.ad.title}</p>}
            <div className="mt-4 space-y-1 rounded-2xl bg-slate-50 p-4 text-sm">
              <div className="flex justify-between"><span>Price</span><span>{formatPrice(o.amount)}</span></div>
              <div className="flex justify-between"><span>GST</span><span>{formatPrice(o.tax)}</span></div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-black"><span>Total</span><span>{formatPrice(o.total)}</span></div>
            </div>
            {data.checkout?.mode === 'test' && <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-800">Test mode: no real money will be charged.</p>}
            {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
            <button onClick={pay} disabled={busy} className="btn-accent mt-5 w-full py-3 text-base">{busy ? <Spinner /> : `Pay ${formatPrice(o.total)}`}</button>
            <p className="mt-3 flex items-center justify-center gap-1 text-xs text-slate-400"><Lock className="h-3 w-3" />Secured by Razorpay · UPI, cards, net banking</p>
          </>
        )}
      </div>
    </div>
  );
}
