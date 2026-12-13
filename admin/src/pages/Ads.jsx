import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ArrowUpCircle, Check, Download, ExternalLink, Flame, Star, Trash2, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { date, dateTime, download, imgUrl, money } from '../api';
import { Badge, Drawer, Empty, Loader, Modal, PageHead, Pager, SearchInput, Tabs } from '../components/ui';

const STATUSES = [['', 'All'], ['pending', 'Pending'], ['active', 'Active'], ['rejected', 'Rejected'], ['sold', 'Sold'], ['inactive', 'Inactive'], ['expired', 'Expired']];

export default function Ads() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const featured = params.get('featured') === 'true';
  const reported = params.get('reported') === 'true';
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [cats, setCats] = useState([]);
  const [sel, setSel] = useState([]);
  const [reject, setReject] = useState(null);
  const [reason, setReason] = useState('');
  const [view, setView] = useState(null);

  const query = { status, q, page, category, city, sort, ...(featured ? { featured: 'true' } : {}), ...(reported ? { reported: 'true' } : {}) };
  const load = useCallback(() => {
    api.get('/admin/ads', { params: query }).then(({ data: d }) => { setData(d); setSel([]); }).catch((e) => toast.error(e.message));
  }, [status, q, page, category, city, sort, featured, reported]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  useEffect(() => { api.get('/admin/categories').then(({ data: d }) => setCats(d.categories.filter((c) => !c.parent))).catch(() => {}); }, []);
  useEffect(() => { setPage(1); }, [status, featured, reported]);

  const patch = async (ad, body, msg) => {
    try {
      const { data: d } = await api.patch(`/admin/ads/${ad._id}`, body);
      setData((x) => ({ ...x, ads: x.ads.map((a) => (a._id === ad._id ? { ...a, ...d.ad, seller: a.seller, category: a.category, subcategory: a.subcategory } : a)) }));
      if (view?._id === ad._id) setView((v) => ({ ...v, ...d.ad, seller: v.seller, category: v.category, subcategory: v.subcategory }));
      toast.success(msg);
    } catch (e) { toast.error(e.message); }
  };
  const bulk = async (action) => {
    if (!sel.length) return;
    if (action === 'delete' && !window.confirm(`Delete ${sel.length} ads permanently?`)) return;
    let rejectReason;
    if (action === 'reject') { rejectReason = window.prompt('Reason for rejection (shown to sellers)', 'Does not follow our posting rules'); if (rejectReason === null) return; }
    try { const { data: d } = await api.post('/admin/ads/bulk', { ids: sel, action, rejectReason }); toast.success(d.message); load(); } catch (e) { toast.error(e.message); }
  };
  const del = async (ad) => {
    if (!window.confirm(`Delete "${ad.title}"?`)) return;
    try { await api.delete(`/admin/ads/${ad._id}`); toast.success('Deleted'); setView(null); load(); } catch (e) { toast.error(e.message); }
  };
  const title = reported ? 'Reported ads' : featured ? 'Featured ads' : status === 'pending' ? 'Pending review' : 'All ads';
  const allSel = data?.ads.length && sel.length === data.ads.length;

  const actions = (a, big) => {
    const cls = big ? 'btn-light' : 'rounded-lg p-2 hover:bg-slate-100';
    return (
      <div className={`flex ${big ? 'flex-wrap gap-2' : 'justify-end gap-0.5'}`}>
        {a.status !== 'active' && <button title="Approve" onClick={() => patch(a, { status: 'active' }, 'Approved')} className={`${cls} text-green-600`}><Check className="h-4 w-4" />{big && 'Approve'}</button>}
        {a.status !== 'rejected' && <button title="Reject" onClick={() => { setReject(a); setReason(''); }} className={`${cls} text-amber-600`}><X className="h-4 w-4" />{big && 'Reject'}</button>}
        <button title={a.isFeatured ? 'Remove featured' : 'Feature 7 days'} onClick={() => patch(a, { isFeatured: !a.isFeatured, featuredDays: 7 }, a.isFeatured ? 'Unfeatured' : 'Featured for 7 days')} className={`${cls} ${a.isFeatured ? 'text-accent-500' : 'text-slate-400'}`}><Star className={`h-4 w-4 ${a.isFeatured ? 'fill-current' : ''}`} />{big && (a.isFeatured ? 'Unfeature' : 'Feature 7 days')}</button>
        <button title="Boost to top" onClick={() => patch(a, { bump: true }, 'Moved to top')} className={`${cls} text-brand-900`}><ArrowUpCircle className="h-4 w-4" />{big && 'Boost to top'}</button>
        {big && <button onClick={() => patch(a, { isUrgent: !a.isUrgent }, 'Updated')} className={`${cls} ${a.isUrgent ? 'text-red-600' : ''}`}><Flame className="h-4 w-4" />{a.isUrgent ? 'Remove urgent' : 'Mark urgent'}</button>}
        {big && a.status === 'active' && <button onClick={() => patch(a, { status: 'inactive' }, 'Deactivated')} className={cls}>Deactivate</button>}
        <a title="Open on site" href={`/item/${a._id}`} target="_blank" rel="noreferrer" className={`${cls} text-slate-500`}><ExternalLink className="h-4 w-4" />{big && 'View on site'}</a>
        <button title="Delete" onClick={() => del(a)} className={`${cls} text-red-600`}><Trash2 className="h-4 w-4" />{big && 'Delete'}</button>
      </div>
    );
  };

  return (
    <>
      <PageHead title={title} subtitle="Moderate, feature and manage every listing">
        <button onClick={() => download('/admin/ads/export', query, 'ads.csv')} className="btn-light"><Download className="h-4 w-4" />Export CSV</button>
      </PageHead>
      {!featured && !reported && <Tabs tabs={STATUSES} value={status} onChange={(v) => setParams(v ? { status: v } : {})} />}
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} onSubmit={() => { setPage(1); load(); }} placeholder="Search title" />
        <select value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }} className="input w-44"><option value="">All categories</option>{cats.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}</select>
        <input value={city} onChange={(e) => setCity(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} placeholder="City" className="input w-36" />
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input w-36"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="price">Highest price</option><option value="views">Most viewed</option></select>
        {sel.length > 0 && (
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            <span className="text-sm font-semibold">{sel.length} selected</span>
            <button onClick={() => bulk('approve')} className="btn-success py-1.5">Approve</button>
            <button onClick={() => bulk('reject')} className="btn-light py-1.5">Reject</button>
            <button onClick={() => bulk('feature')} className="btn-light py-1.5">Feature</button>
            <button onClick={() => bulk('bump')} className="btn-light py-1.5">Boost</button>
            <button onClick={() => bulk('deactivate')} className="btn-light py-1.5">Deactivate</button>
            <button onClick={() => bulk('delete')} className="btn-danger py-1.5">Delete</button>
          </div>
        )}
      </div>
      <div className="card overflow-x-auto">
        {!data ? <Loader /> : !data.ads.length ? <Empty text="No ads found" /> : (
          <table className="w-full min-w-[1000px]">
            <thead><tr>
              <th className="th w-10"><input type="checkbox" checked={!!allSel} onChange={() => setSel(allSel ? [] : data.ads.map((a) => a._id))} /></th>
              <th className="th">Ad</th><th className="th">Seller</th><th className="th">Price</th><th className="th">Status</th><th className="th">Views</th><th className="th">Posted</th><th className="th text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.ads.map((a) => (
                <tr key={a._id} className={`hover:bg-slate-50 ${sel.includes(a._id) ? 'bg-brand-50/50' : ''}`}>
                  <td className="td"><input type="checkbox" checked={sel.includes(a._id)} onChange={() => setSel(sel.includes(a._id) ? sel.filter((x) => x !== a._id) : [...sel, a._id])} /></td>
                  <td className="td">
                    <button onClick={() => setView(a)} className="flex items-center gap-3 text-left">
                      <img src={imgUrl(a.images?.[0])} onError={(e) => { e.currentTarget.src = imgUrl(); }} alt="" className="h-12 w-14 rounded-lg object-cover" />
                      <div><div className="max-w-[280px] truncate font-semibold hover:text-brand-900">{a.title}</div><div className="text-xs text-slate-500">{a.category?.name}{a.subcategory ? ` › ${a.subcategory.name}` : ''} · {a.location?.city}</div></div>
                    </button>
                  </td>
                  <td className="td"><div>{a.seller?.name}</div><div className="text-xs text-slate-500">{a.seller?.phone || a.seller?.email}</div></td>
                  <td className="td font-semibold">{money(a.price)}</td>
                  <td className="td"><div className="flex flex-wrap gap-1"><Badge s={a.status} />{a.isFeatured && <Badge s="featured">Featured</Badge>}{a.isUrgent && <Badge s="rejected">Urgent</Badge>}</div></td>
                  <td className="td">{a.views}</td>
                  <td className="td text-xs text-slate-500">{date(a.createdAt)}</td>
                  <td className="td">{actions(a)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </div>

      <Modal open={!!reject} onClose={() => setReject(null)} title="Reject ad">
        <p className="mb-3 text-sm text-slate-600">{reject?.title}</p>
        <label className="label">Reason (shown to the seller)</label>
        <div className="mb-2 flex flex-wrap gap-1.5">
          {['Images are not clear', 'Wrong category', 'Prohibited item', 'Duplicate ad', 'Price looks fake', 'Contact details in images'].map((r) => <button key={r} onClick={() => setReason(r)} className="rounded-full bg-slate-100 px-2.5 py-1 text-xs hover:bg-slate-200">{r}</button>)}
        </div>
        <textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} className="input" />
        <button onClick={() => { patch(reject, { status: 'rejected', rejectReason: reason }, 'Rejected'); setReject(null); }} className="btn-danger mt-4 w-full">Reject ad</button>
      </Modal>

      <Drawer open={!!view} onClose={() => setView(null)} title={view?.title}>
        {view && (
          <div className="space-y-5">
            <div className="flex gap-2 overflow-x-auto pb-1">{view.images.map((i) => <img key={i} src={imgUrl(i)} alt="" className="h-40 rounded-xl object-cover" />)}</div>
            <div className="flex flex-wrap items-center gap-2"><span className="text-2xl font-black">{money(view.price)}</span><Badge s={view.status} />{view.isFeatured && <Badge s="featured">Featured till {date(view.featuredUntil)}</Badge>}</div>
            {actions(view, true)}
            <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-3">
              {[['Category', `${view.category?.name || ''}${view.subcategory ? ` › ${view.subcategory.name}` : ''}`], ['Location', [view.location?.locality, view.location?.city, view.location?.state].filter(Boolean).join(', ')], ['Condition', view.condition || '-'], ['Views', view.views], ['Favourites', view.favoritesCount], ['Chats', view.chatCount || 0], ['Posted', dateTime(view.createdAt)], ['Last boosted', dateTime(view.bumpedAt || view.createdAt)], ['Expires', date(view.expiresAt)]].map(([k, v]) => (
                <div key={k} className="rounded-xl bg-slate-50 px-3 py-2"><div className="text-xs text-slate-500">{k}</div><div className="font-semibold">{v}</div></div>
              ))}
            </div>
            {Object.keys(view.attributes || {}).length > 0 && <div className="grid grid-cols-2 gap-2 text-sm">{Object.entries(view.attributes).map(([k, v]) => <div key={k} className="rounded-xl border border-slate-100 px-3 py-2"><span className="text-slate-500">{k.replace('_', ' ')}: </span><b>{v}</b></div>)}</div>}
            <div><h4 className="mb-1 font-bold">Description</h4><p className="whitespace-pre-line text-sm text-slate-700">{view.description}</p></div>
            <div className="rounded-xl bg-slate-50 p-4 text-sm"><h4 className="mb-1 font-bold">Seller</h4>{view.seller?.name} · {view.seller?.phone || '-'} · {view.seller?.email || '-'}</div>
            {view.rejectReason && <p className="text-sm text-red-600">Rejected: {view.rejectReason}</p>}
          </div>
        )}
      </Drawer>
    </>
  );
}
