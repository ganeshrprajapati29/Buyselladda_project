import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, Ban, Search, Shield, Trash2, Undo2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { date, imgUrl } from '../api';
import { Badge, Empty, Loader, PageHead, Pager } from '../components/ui';

export default function Users({ me }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);

  const load = useCallback(() => {
    api.get('/admin/users', { params: { q, page, status } }).then(({ data: d }) => setData(d)).catch((e) => toast.error(e.message));
  }, [q, page, status]);
  useEffect(() => { load(); }, [load]);

  const patch = async (u, body, msg) => {
    try {
      const { data: d } = await api.patch(`/admin/users/${u._id}`, body);
      setData((x) => ({ ...x, users: x.users.map((y) => (y._id === u._id ? { ...y, ...d.user } : y)) }));
      toast.success(msg);
    } catch (e) { toast.error(e.message); }
  };

  const del = async (u) => {
    if (!window.confirm(`Delete ${u.name} and all their ads and chats? This cannot be undone.`)) return;
    try { await api.delete(`/admin/users/${u._id}`); toast.success('User deleted'); load(); } catch (e) { toast.error(e.message); }
  };

  return (
    <>
      <PageHead title="Users">
        <select value={status} onChange={(e) => { setPage(1); setStatus(e.target.value); }} className="input w-36"><option value="">All users</option><option value="banned">Banned</option></select>
        <form onSubmit={(e) => { e.preventDefault(); setPage(1); load(); }} className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email or phone" className="input w-60 pl-9" />
        </form>
      </PageHead>
      <div className="card overflow-x-auto">
        {!data ? <Loader /> : !data.users.length ? <Empty text="No users found" /> : (
          <table className="w-full min-w-[820px]">
            <thead className="border-b bg-slate-50"><tr><th className="th">User</th><th className="th">Contact</th><th className="th">Ads</th><th className="th">Status</th><th className="th">Joined</th><th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y">
              {data.users.map((u) => (
                <tr key={u._id} className="hover:bg-slate-50">
                  <td className="td">
                    <div className="flex items-center gap-3">
                      {u.avatar ? <img src={imgUrl(u.avatar)} alt="" className="h-9 w-9 rounded-full object-cover" /> : <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-900 text-xs font-bold text-white">{u.name[0]}</div>}
                      <div><div className="flex items-center gap-1 font-semibold">{u.name}{u.isVerified && <BadgeCheck className="h-4 w-4 text-brand-500" />}</div>{u.role === 'admin' && <span className="text-xs font-bold text-accent-500">ADMIN</span>}</div>
                    </div>
                  </td>
                  <td className="td"><div>{u.phone ? `+91 ${u.phone}` : '-'}</div><div className="text-xs text-slate-500">{u.email || ''}</div></td>
                  <td className="td">{u.adCount}</td>
                  <td className="td">{u.isBanned ? <Badge s="rejected">Banned</Badge> : <Badge s="active">Active</Badge>}</td>
                  <td className="td text-xs text-slate-500">{date(u.createdAt)}</td>
                  <td className="td">
                    {u._id !== me._id && (
                      <div className="flex justify-end gap-1">
                        <button title={u.isVerified ? 'Remove verified' : 'Mark verified'} onClick={() => patch(u, { isVerified: !u.isVerified }, 'Updated')} className={`rounded-lg p-2 hover:bg-blue-50 ${u.isVerified ? 'text-brand-500' : 'text-slate-400'}`}><BadgeCheck className="h-4 w-4" /></button>
                        <button title={u.role === 'admin' ? 'Remove admin' : 'Make admin'} onClick={() => window.confirm('Change admin access for this user?') && patch(u, { role: u.role === 'admin' ? 'user' : 'admin' }, 'Role updated')} className={`rounded-lg p-2 hover:bg-orange-50 ${u.role === 'admin' ? 'text-accent-500' : 'text-slate-400'}`}><Shield className="h-4 w-4" /></button>
                        {u.isBanned
                          ? <button title="Unban" onClick={() => patch(u, { isBanned: false }, 'User unbanned')} className="rounded-lg p-2 text-green-600 hover:bg-green-50"><Undo2 className="h-4 w-4" /></button>
                          : <button title="Ban" onClick={() => window.confirm(`Ban ${u.name}? Their live ads will be deactivated.`) && patch(u, { isBanned: true }, 'User banned')} className="rounded-lg p-2 text-amber-600 hover:bg-amber-50"><Ban className="h-4 w-4" /></button>}
                        <button title="Delete" onClick={() => del(u)} className="rounded-lg p-2 text-red-600 hover:bg-red-50"><Trash2 className="h-4 w-4" /></button>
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
