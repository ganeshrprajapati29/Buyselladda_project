import { useCallback, useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import api, { date } from '../api';
import { Badge, Empty, Loader, PageHead, Pager } from '../components/ui';

const REASONS = { fraud: 'Fraud / Scam', offensive: 'Offensive', duplicate: 'Duplicate', wrong_category: 'Wrong category', sold: 'Already sold', other: 'Other' };

export default function Reports() {
  const [status, setStatus] = useState('open');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    api.get('/admin/reports', { params: { status, page } }).then(({ data: d }) => setData(d)).catch((e) => toast.error(e.message));
  }, [status, page]);
  useEffect(() => { load(); }, [load]);

  const act = async (r, body, msg) => {
    if (body.action === 'ban_user' && !window.confirm('Ban this user and deactivate all their ads?')) return;
    try { await api.patch(`/admin/reports/${r._id}`, body); toast.success(msg); load(); } catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <PageHead title="Reports">
        {['open', 'resolved', 'dismissed', ''].map((s) => (
          <button key={s} onClick={() => { setPage(1); setStatus(s); }} className={`rounded-full px-3 py-1.5 text-sm font-semibold capitalize ${status === s ? 'bg-brand-900 text-white' : 'bg-white ring-1 ring-slate-200'}`}>{s || 'All'}</button>
        ))}
      </PageHead>
      <div className="card overflow-x-auto">
        {!data ? <Loader /> : !data.reports.length ? <Empty text="No reports 🎉" /> : (
          <table className="w-full min-w-[900px]">
            <thead className="border-b bg-slate-50"><tr><th className="th">Reported</th><th className="th">Reason</th><th className="th">By</th><th className="th">Status</th><th className="th">Date</th><th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y">
              {data.reports.map((r) => (
                <tr key={r._id}>
                  <td className="td">
                    {r.ad ? <a href={`/item/${r.ad._id}`} target="_blank" rel="noreferrer" className="font-semibold text-brand-500 hover:underline">Ad: {r.ad.title}</a> : r.reportedUser ? <span className="font-semibold">User: {r.reportedUser.name}</span> : <span className="text-slate-400">Deleted</span>}
                    {r.ad && <div className="text-xs"><Badge s={r.ad.status} /></div>}
                  </td>
                  <td className="td"><div className="font-medium">{REASONS[r.reason]}</div>{r.comment && <div className="max-w-xs text-xs text-slate-500">{r.comment}</div>}</td>
                  <td className="td text-sm">{r.reporter?.name}</td>
                  <td className="td"><Badge s={r.status} /></td>
                  <td className="td text-xs text-slate-500">{date(r.createdAt)}</td>
                  <td className="td">
                    {r.status === 'open' && (
                      <div className="flex flex-wrap justify-end gap-1">
                        {r.ad && <button onClick={() => act(r, { status: 'resolved', action: 'deactivate_ad' }, 'Ad deactivated')} className="btn-light px-2 py-1 text-xs">Deactivate ad</button>}
                        <button onClick={() => act(r, { status: 'resolved', action: 'ban_user' }, 'User banned')} className="btn-danger px-2 py-1 text-xs">Ban user</button>
                        <button onClick={() => act(r, { status: 'dismissed' }, 'Dismissed')} className="btn-light px-2 py-1 text-xs">Dismiss</button>
                      </div>
                    )}
                  </td>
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
