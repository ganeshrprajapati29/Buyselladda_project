import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Check, ExternalLink, Search, Star, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { date, imgUrl, money } from '../api';
import { Badge, Empty, Loader, Modal, PageHead, Pager } from '../components/ui';

const STATUSES = ['', 'pending', 'active', 'rejected', 'sold', 'inactive', 'expired'];

export default function Ads() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [reject, setReject] = useState(null);
  const [reason, setReason] = useState('');
  const [view, setView] = useState(null);

  const load = useCallback(() => {
    api.get('/admin/ads', { params: { status, q, page } }).then(({ data: d }) => setData(d)).catch((e) => toast.error(e.message));
  }, [status, q, page]);
  useEffect(() => { load(); }, [load]);

  const patch = async (ad, body, msg) => {
    try {
      const { data: d } = await api.patch(`/admin/ads/${ad._id}`, body);
      setData((x) => ({ ...x, ads: x.ads.map((a) => (a._id === ad._id ? { ...a, ...d.ad, seller: a.seller, category: a.category } : a)) }));
      toast.success(msg);
    } catch (e) { toast.error(e.message); }
  };

  const del = async (ad) => {
    if (!window.confirm(`Delete "${ad.title}"?`)) return;
    try { await api.delete(`/admin/ads/${ad._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <PageHead title="Ads">
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); load(); }} className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title" className="input w-56 pl-9" />
        </form>
      </PageHead>
      <div className="mb-4 flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button key={s} onClick={() => { setPage(1); setParams(s ? { status: s } : {}); }} className={`rounded-full px-3 py-1.5 text-sm font-semibold capitalize ${status === s ? 'bg-brand-900 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{s || 'All'}</button>
        ))}
      </div>
      <div className="card overflow-x-auto">
        {!data ? <Loader /> : !data.ads.length ? <Empty text="No ads found" /> : (
          <table className="w-full min-w-[900px]">
            <thead className="border-b bg-slate-50"><tr><th className="th">Ad</th><th className="th">Seller</th><th className="th">Price</th><th className="th">Status</th><th className="th">Posted</th><th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y">
              {data.ads.map((a) => (
                <tr key={a._id} className="hover:bg-slate-50">
                  <td className="td">
                    <button onClick={() => setView(a)} className="flex items-center gap-3 text-left">
                      <img src={imgUrl(a.images?.[0])} onError={(e) => { e.currentTarget.src = imgUrl(); }} alt="" className="h-12 w-14 rounded object-cover" />
                      <div><div className="max-w-[260px] truncate font-semibold">{a.title}</div><div className="text-xs text-slate-500">{a.category?.name} · {a.location?.city}</div></div>
                    </button>
                  </td>
                  <td className="td"><div>{a.seller?.name}</div><div className="text-xs text-slate-500">{a.seller?.phone || a.seller?.email}</div></td>
                  <td className="td font-semibold">{money(a.price)}</td>
                  <td className="td"><Badge s={a.status} />{a.isFeatured && <span className="ml-1 rounded bg-accent-500 px-1.5 py-0.5 text-[10px] font-bold text-white">FEATURED</span>}</td>
                  <td className="td text-xs text-slate-500">{date(a.createdAt)}</td>
                  <td className="td">
                    <div className="flex justify-end gap-1">
                      {a.status !== 'active' && <button title="Approve" onClick={() => patch(a, { status: 'active' }, 'Approved')} className="rounded-lg p-2 text-green-600 hover:bg-green-50"><Check className="h-4 w-4" /></button>}
                      {a.status !== 'rejected' && <button title="Reject" onClick={() => { setReject(a); setReason(''); }} className="rounded-lg p-2 text-amber-600 hover:bg-amber-50"><X className="h-4 w-4" /></button>}
                      <button title={a.isFeatured ? 'Remove featured' : 'Feature 7 days'} onClick={() => patch(a, { isFeatured: !a.isFeatured, featuredDays: 7 }, a.isFeatured ? 'Unfeatured' : 'Featured for 7 days')} className={`rounded-lg p-2 hover:bg-orange-50 ${a.isFeatured ? 'text-accent-500' : 'text-slate-400'}`}><Star className={`h-4 w-4 ${a.isFeatured ? 'fill-current' : ''}`} /></button>
                      <a title="Open on site" href={`/item/${a._id}`} target="_blank" rel="noreferrer" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><ExternalLink className="h-4 w-4" /></a>
                      <button title="Delete" onClick={() => del(a)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.page} pages={data.pages} onPage={setPage} />}
      </div>

      <Modal open={!!reject} onClose={() => setReject(null)} title="Reject ad">
        <p className="mb-3 text-sm text-slate-600">{reject?.title}</p>
        <label className="label">Reason (shown to the seller)</label>
        <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="input" placeholder="e.g. Images are not clear / Prohibited item" />
        <button onClick={() => { patch(reject, { status: 'rejected', rejectReason: reason }, 'Rejected'); setReject(null); }} className="btn-danger mt-4 w-full">Reject ad</button>
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title={view?.title} wide>
        {view && (
          <div className="space-y-4">
            <div className="flex gap-2 overflow-x-auto">{view.images.map((i) => <img key={i} src={imgUrl(i)} alt="" className="h-40 rounded-lg object-cover" />)}</div>
            <div className="text-2xl font-black">{money(view.price)}</div>
            <p className="whitespace-pre-line text-sm text-slate-700">{view.description}</p>
            <div className="grid grid-cols-2 gap-2 text-sm">
              {Object.entries(view.attributes || {}).map(([k, v]) => <div key={k} className="rounded bg-slate-50 px-3 py-2"><span className="text-slate-500">{k}: </span><b>{v}</b></div>)}
            </div>
            <div className="text-sm text-slate-500">Views: {view.views} · Favourites: {view.favoritesCount} · Location: {view.location?.city}, {view.location?.state}</div>
          </div>
        )}
      </Modal>
    </>
  );
}
