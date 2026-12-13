import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BadgeCheck, Ban, Building2, Download, Gift, Trash2, Undo2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { date, dateTime, download, imgUrl, money } from '../api';
import { Badge, Drawer, Empty, Loader, PageHead, Pager, SearchInput, Tabs } from '../components/ui';

export default function Users() {
  const [params, setParams] = useSearchParams();
  const status = params.get('status') || '';
  const accountType = params.get('accountType') || '';
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [view, setView] = useState(null);

  const query = { q, page, status, accountType, city, sort };
  const load = useCallback(() => {
    api.get('/admin/users', { params: query }).then(({ data: d }) => setData(d)).catch((e) => toast.error(e.message));
  }, [q, page, status, accountType, city, sort]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [load]);
  useEffect(() => { setPage(1); }, [status, accountType]);

  const open = async (u) => {
    setView({ user: u });
    try { const { data: d } = await api.get(`/admin/users/${u._id}`); setView(d); } catch (e) { toast.error(e.message); }
  };
  const patch = async (u, body, msg) => {
    try {
      const { data: d } = await api.patch(`/admin/users/${u._id}`, body);
      setData((x) => ({ ...x, users: x.users.map((y) => (y._id === u._id ? { ...y, ...d.user } : y)) }));
      if (view?.user?._id === u._id) setView((v) => ({ ...v, user: { ...v.user, ...d.user } }));
      toast.success(msg);
    } catch (e) { toast.error(e.message); }
  };
  const del = async (u) => {
    if (!window.confirm(`Delete ${u.name} and all their ads and chats? This cannot be undone.`)) return;
    try { await api.delete(`/admin/users/${u._id}`); toast.success('User deleted'); setView(null); load(); } catch (e) { toast.error(e.message); }
  };
  const credits = async (u) => {
    const n = window.prompt('How many free ads to give this user?', '5');
    if (!n) return;
    try { await api.post(`/admin/users/${u._id}/credits`, { adSlots: n, days: 30 }); toast.success('Credits added'); open(u); } catch (e) { toast.error(e.message); }
  };

  const actionBtns = (u, big) => {
    const cls = big ? 'btn-light' : 'rounded-lg p-2 hover:bg-slate-100';
    return (
      <div className={`flex ${big ? 'flex-wrap gap-2' : 'justify-end gap-0.5'}`}>
        <button title={u.isVerified ? 'Remove verified' : 'Mark verified'} onClick={() => patch(u, { isVerified: !u.isVerified }, 'Updated')} className={`${cls} ${u.isVerified ? 'text-brand-900' : 'text-slate-400'}`}><BadgeCheck className="h-4 w-4" />{big && (u.isVerified ? 'Unverify' : 'Verify')}</button>
        <button title="Business account" onClick={() => patch(u, { accountType: u.accountType === 'business' ? 'individual' : 'business' }, 'Updated')} className={`${cls} ${u.accountType === 'business' ? 'text-violet-600' : 'text-slate-400'}`}><Building2 className="h-4 w-4" />{big && (u.accountType === 'business' ? 'Make individual' : 'Make business')}</button>
        <button title="Give free ads" onClick={() => credits(u)} className={`${cls} text-leaf-600`}><Gift className="h-4 w-4" />{big && 'Give free ads'}</button>
        {u.isBanned
          ? <button title="Unban" onClick={() => patch(u, { isBanned: false }, 'User unbanned')} className={`${cls} text-green-600`}><Undo2 className="h-4 w-4" />{big && 'Unban'}</button>
          : <button title="Ban" onClick={() => window.confirm(`Ban ${u.name}? Their live ads will be deactivated.`) && patch(u, { isBanned: true }, 'User banned')} className={`${cls} text-amber-600`}><Ban className="h-4 w-4" />{big && 'Ban'}</button>}
        <button title="Delete" onClick={() => del(u)} className={`${cls} text-red-600`}><Trash2 className="h-4 w-4" />{big && 'Delete'}</button>
      </div>
    );
  };

  const title = status === 'banned' ? 'Banned users' : accountType === 'business' ? 'Business accounts' : 'Users';
  return (
    <>
      <PageHead title={title} subtitle="Manage customers, verification, credits and access">
        <button onClick={() => download('/admin/users/export', query, 'users.csv')} className="btn-light"><Download className="h-4 w-4" />Export CSV</button>
      </PageHead>
      <Tabs tabs={[['', 'All'], ['active', 'Active'], ['verified', 'Verified'], ['banned', 'Banned']]} value={status} onChange={(v) => setParams({ ...(v ? { status: v } : {}), ...(accountType ? { accountType } : {}) })} />
      <div className="card mb-4 flex flex-wrap items-center gap-2 p-3">
        <SearchInput value={q} onChange={setQ} onSubmit={() => { setPage(1); load(); }} placeholder="Name, email or phone" className="w-64" />
        <input value={city} onChange={(e) => setCity(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} placeholder="City" className="input w-36" />
        <select value={accountType} onChange={(e) => setParams({ ...(status ? { status } : {}), ...(e.target.value ? { accountType: e.target.value } : {}) })} className="input w-40"><option value="">All types</option><option value="individual">Individual</option><option value="business">Business</option></select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} className="input w-36"><option value="newest">Newest</option><option value="oldest">Oldest</option><option value="name">Name</option></select>
      </div>
      <div className="card overflow-x-auto">
        {!data ? <Loader /> : !data.users.length ? <Empty text="No users found" /> : (
          <table className="w-full min-w-[900px]">
            <thead><tr><th className="th">User</th><th className="th">Contact</th><th className="th">City</th><th className="th">Ads</th><th className="th">Status</th><th className="th">Joined</th><th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50">
                  <td className="td">
                    <button onClick={() => open(u)} className="flex items-center gap-3 text-left">
                      {u.avatar ? <img src={imgUrl(u.avatar)} alt="" className="h-9 w-9 rounded-full object-cover" /> : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-900 text-xs font-bold text-white">{u.name[0]}</div>}
                      <div><div className="flex items-center gap-1 font-semibold hover:text-brand-900">{u.name}{u.isVerified && <BadgeCheck className="h-4 w-4 text-brand-900" />}</div>{u.accountType === 'business' && <span className="text-xs font-bold text-violet-600">BUSINESS{u.businessName ? ` · ${u.businessName}` : ''}</span>}</div>
                    </button>
                  </td>
                  <td className="td"><div>{u.phone ? `+91 ${u.phone}` : '-'}</div><div className="text-xs text-slate-500">{u.email || ''}</div></td>
                  <td className="td">{u.location?.city || '-'}</td>
                  <td className="td">{u.adCount}</td>
                  <td className="td">{u.isBanned ? <Badge s="rejected">Banned</Badge> : <Badge s="active">Active</Badge>}</td>
                  <td className="td text-xs text-slate-500">{date(u.createdAt)}</td>
                  <td className="td">{actionBtns(u)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {data && <Pager page={data.page} pages={data.pages} total={data.total} onPage={setPage} />}
      </div>

      <Drawer open={!!view} onClose={() => setView(null)} title={view?.user?.name}>
        {view?.user && (
          <div className="space-y-5">
            <div className="flex items-center gap-4">
              {view.user.avatar ? <img src={imgUrl(view.user.avatar)} alt="" className="h-16 w-16 rounded-full object-cover" /> : <div className="flex h-16 w-16 items-center justify-center rounded-full bg-brand-900 text-xl font-bold text-white">{view.user.name[0]}</div>}
              <div>
                <div className="text-lg font-black">{view.user.name}</div>
                <div className="text-sm text-slate-500">{view.user.phone ? `+91 ${view.user.phone}` : ''} {view.user.email || ''}</div>
                <div className="text-xs text-slate-400">Joined {date(view.user.createdAt)}{view.user.lastLoginAt ? ` · last login ${dateTime(view.user.lastLoginAt)}` : ''}</div>
              </div>
            </div>
            {actionBtns(view.user, true)}
            {view.ads && (
              <>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-slate-50 p-3"><div className="text-xl font-black">{view.ads.length}</div><div className="text-xs text-slate-500">Ads</div></div>
                  <div className="rounded-xl bg-slate-50 p-3"><div className="text-xl font-black">{money(view.orders.filter((o) => o.status === 'paid').reduce((n, o) => n + o.total, 0))}</div><div className="text-xs text-slate-500">Spent</div></div>
                  <div className="rounded-xl bg-slate-50 p-3"><div className="text-xl font-black">{view.reportsAgainst}</div><div className="text-xs text-slate-500">Reports against</div></div>
                </div>
                <div><h4 className="mb-2 font-bold">Ads</h4>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                    {view.ads.map((a) => <div key={a._id} className="flex items-center gap-3 p-2.5 text-sm"><img src={imgUrl(a.images?.[0])} alt="" className="h-10 w-12 rounded object-cover" /><span className="flex-1 truncate">{a.title}</span><Badge s={a.status} /><span className="w-20 text-right font-semibold">{money(a.price)}</span></div>)}
                    {!view.ads.length && <p className="p-3 text-sm text-slate-500">No ads</p>}
                  </div>
                </div>
                <div><h4 className="mb-2 font-bold">Orders</h4>
                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-100">
                    {view.orders.map((o) => <div key={o._id} className="flex items-center gap-3 p-2.5 text-sm"><span className="flex-1 truncate">{o.packageSnapshot?.name} <span className="text-xs text-slate-400">#{o.orderNo}</span></span><Badge s={o.status} /><span className="w-20 text-right font-semibold">{money(o.total)}</span></div>)}
                    {!view.orders.length && <p className="p-3 text-sm text-slate-500">No orders</p>}
                  </div>
                </div>
                <div><h4 className="mb-2 font-bold">Ad credits</h4>
                  {view.entitlements.map((e) => <div key={e._id} className="flex justify-between text-sm"><span>{e.name}</span><span className="font-semibold">{e.remaining}/{e.total} · till {date(e.expiresAt)}</span></div>)}
                  {!view.entitlements.length && <p className="text-sm text-slate-500">No credits</p>}
                </div>
              </>
            )}
          </div>
        )}
      </Drawer>
    </>
  );
}
