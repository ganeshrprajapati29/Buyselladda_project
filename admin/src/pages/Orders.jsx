import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Download, RotateCcw, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { dateTime, download, money } from '../api';
import { Badge, Empty, Loader, PageHead, Pager, SearchInput, Tabs } from '../components/ui';

export default function Orders() {
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const query = { status, q, page, from, to };
  const load = useCallback(() => {
    api.get('/admin/orders', { params: query }).then(({ data: d }) => setData(d)).catch((e) => toast.error(e.message));
  }, [status, q, page, from, to]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);

  const act = async (o, s, msg) => {
    if (!window.confirm(`${msg} order #${o.orderNo}?`)) return;
    try { await api.patch(`/admin/orders/${o._id}`, { status: s }); toast.success('Order updated'); load(); } catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <PageHead title="Orders & payments" subtitle="Every package purchase with GST, gateway and payment reference">
        <button onClick={() => download('/admin/orders/export', query, 'orders.csv')} className="btn-light"><Download className="h-4 w-4" />Export CSV</button>
      </PageHead>
      <Tabs tabs={[['', 'All'], ['paid', 'Paid'], ['created', 'Pending'], ['failed', 'Failed'], ['refunded', 'Refunded'], ['cancelled', 'Cancelled']]} value={status} onChange={(v) => { setStatus(v); setPage(1); }} />
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} onSubmit={() => { setPage(1); load(); }} placeholder="Order no. or payment ID" />
        <label className="flex items-center gap-1 text-sm">From <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="input w-40" /></label>
        <label className="flex items-center gap-1 text-sm">To <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="input w-40" /></label>
        {data && <div className="ml-auto rounded-xl bg-emerald-50 px-4 py-2 text-sm font-bold text-emerald-700">Paid total: {money(data.paidTotal)}</div>}
      </div>
      <div className="card overflow-x-auto">
        {!data ? <Loader /> : !data.orders.length ? <Empty text="No orders" /> : (
          <table className="w-full min-w-[1000px]">
            <thead><tr><th className="th">Order</th><th className="th">Customer</th><th className="th">Package</th><th className="th">Amount</th><th className="th">GST</th><th className="th">Total</th><th className="th">Status</th><th className="th">Gateway</th><th className="th">Date</th><th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.orders.map((o) => (
                <tr key={o._id} className="hover:bg-slate-50">
                  <td className="td"><div className="font-mono text-xs font-semibold">{o.orderNo}</div>{o.paymentId && <div className="font-mono text-[11px] text-slate-400">{o.paymentId}</div>}</td>
                  <td className="td"><div>{o.user?.name}</div><div className="text-xs text-slate-500">{o.user?.phone || o.user?.email}</div></td>
                  <td className="td"><div className="font-medium">{o.packageSnapshot?.name}</div>{o.ad && <div className="max-w-[200px] truncate text-xs text-slate-500">{o.ad.title}</div>}</td>
                  <td className="td">{money(o.amount)}</td>
                  <td className="td">{money(o.tax)}</td>
                  <td className="td font-bold">{money(o.total)}</td>
                  <td className="td"><Badge s={o.status} /></td>
                  <td className="td capitalize">{o.gateway}</td>
                  <td className="td text-xs text-slate-500">{dateTime(o.createdAt)}</td>
                  <td className="td">
                    <div className="flex justify-end gap-0.5">
                      {o.status !== 'paid' && <button title="Mark paid & apply" onClick={() => act(o, 'paid', 'Mark as paid and apply')} className="rounded-lg p-2 text-green-600 hover:bg-green-50"><CheckCircle2 className="h-4 w-4" /></button>}
                      {o.status === 'paid' && <button title="Mark refunded" onClick={() => act(o, 'refunded', 'Mark as refunded')} className="rounded-lg p-2 text-purple-600 hover:bg-purple-50"><RotateCcw className="h-4 w-4" /></button>}
                      {o.status === 'created' && <button title="Cancel" onClick={() => act(o, 'cancelled', 'Cancel')} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><XCircle className="h-4 w-4" /></button>}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </div>
    </>
  );
}
