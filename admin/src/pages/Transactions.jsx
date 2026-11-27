import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { date, money } from '../api';
import { Badge, Empty, Loader, PageHead, Pager } from '../components/ui';

export default function Transactions() {
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  useEffect(() => { api.get('/admin/transactions', { params: { page } }).then(({ data: d }) => setData(d)).catch((e) => toast.error(e.message)); }, [page]);
  return (
    <>
      <PageHead title="Transactions" />
      <div className="card overflow-x-auto">
        {!data ? <Loader /> : !data.transactions.length ? <Empty text="No transactions yet" /> : (
          <table className="w-full min-w-[760px]">
            <thead className="border-b bg-slate-50"><tr><th className="th">Reference</th><th className="th">User</th><th className="th">Ad</th><th className="th">Package</th><th className="th">Amount</th><th className="th">Status</th><th className="th">Date</th></tr></thead>
            <tbody className="divide-y">
              {data.transactions.map((t) => (
                <tr key={t._id}>
                  <td className="td font-mono text-xs">{t.paymentRef}</td>
                  <td className="td">{t.user?.name}<div className="text-xs text-slate-500">{t.user?.phone || t.user?.email}</div></td>
                  <td className="td max-w-[200px] truncate">{t.ad?.title || '—'}</td>
                  <td className="td">{t.package?.name}</td>
                  <td className="td font-semibold">{money(t.amount)}</td>
                  <td className="td"><Badge s={t.status} /></td>
                  <td className="td text-xs text-slate-500">{date(t.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      </div>
    </>
  );
}
