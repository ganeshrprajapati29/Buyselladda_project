import { useEffect, useState } from 'react';
import { KeyRound, Pencil, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { date } from '../api';
import { Loader, Modal, PageHead, Tabs } from '../components/ui';

const LABELS = { dashboard: 'Dashboard', ads: 'Ads', users: 'Users', categories: 'Categories', locations: 'Locations', packages: 'Packages', orders: 'Orders', banners: 'Banners', reports: 'Reports', tickets: 'Support tickets', pages: 'CMS pages', faqs: 'FAQs', notifications: 'Notifications', settings: 'Settings', payments: 'Payment gateway', admins: 'Admins & roles', logs: 'Activity logs', keywords: 'Spam keywords' };

export default function Admins({ me }) {
  const [tab, setTab] = useState('admins');
  const [data, setData] = useState(null);
  const [editAdmin, setEditAdmin] = useState(null);
  const [editRole, setEditRole] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => api.get('/admin/admins').then(({ data: d }) => setData(d)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);
  if (!data) return <Loader />;

  const saveAdmin = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editAdmin._id) await api.patch(`/admin/admins/${editAdmin._id}`, { name: editAdmin.name, adminRole: editAdmin.adminRole || null, ...(editAdmin.password ? { password: editAdmin.password } : {}) });
      else await api.post('/admin/admins', editAdmin);
      toast.success('Saved'); setEditAdmin(null); load();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  const saveRole = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (editRole._id) await api.put(`/admin/roles/${editRole._id}`, editRole); else await api.post('/admin/roles', editRole);
      toast.success('Role saved'); setEditRole(null); load();
    } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  const removeAdmin = async (a) => { if (!window.confirm(`Remove admin access for ${a.name}?`)) return; try { await api.delete(`/admin/admins/${a._id}`); toast.success('Removed'); load(); } catch (e) { toast.error(e.message); } };
  const removeRole = async (r) => { if (!window.confirm(`Delete role ${r.name}?`)) return; try { await api.delete(`/admin/roles/${r._id}`); toast.success('Deleted'); load(); } catch (e) { toast.error(e.message); } };

  return (
    <>
      <PageHead title="Admins & roles" subtitle="Give your team access only to the sections they need">
        {tab === 'admins' ? <button onClick={() => setEditAdmin({ name: '', email: '', password: '', adminRole: '' })} className="btn-primary"><Plus className="h-4 w-4" />Add admin</button>
          : <button onClick={() => setEditRole({ name: '', description: '', permissions: ['dashboard'] })} className="btn-primary"><Plus className="h-4 w-4" />New role</button>}
      </PageHead>
      <Tabs tabs={[['admins', 'Admins', data.admins.length], ['roles', 'Roles', data.roles.length]]} value={tab} onChange={setTab} />
      {tab === 'admins' ? (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[700px]">
            <thead><tr><th className="th">Admin</th><th className="th">Role</th><th className="th">Last login</th><th className="th text-right">Actions</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {data.admins.map((a) => (
                <tr key={a._id}>
                  <td className="td"><div className="font-semibold">{a.name}{a._id === me._id && <span className="ml-2 text-xs text-slate-400">(you)</span>}</div><div className="text-xs text-slate-500">{a.email}</div></td>
                  <td className="td">{a.adminRole ? <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">{a.adminRole.name}</span> : <span className="flex items-center gap-1 text-xs font-bold text-accent-600"><ShieldCheck className="h-3.5 w-3.5" />Super admin</span>}</td>
                  <td className="td text-xs text-slate-500">{a.lastLoginAt ? date(a.lastLoginAt) : '-'}</td>
                  <td className="td"><div className="flex justify-end gap-0.5">
                    <button onClick={() => setEditAdmin({ _id: a._id, name: a.name, email: a.email, adminRole: a.adminRole?._id || '', password: '' })} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Edit"><Pencil className="h-4 w-4" /></button>
                    {a._id !== me._id && <button onClick={() => removeAdmin(a)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>}
                  </div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.roles.map((r) => (
            <div key={r._id} className="card p-5">
              <div className="flex items-start justify-between">
                <div><div className="flex items-center gap-2 font-bold text-ink"><KeyRound className="h-4 w-4 text-brand-900" />{r.name}</div><div className="text-sm text-slate-500">{r.description}</div></div>
                <div className="flex gap-0.5"><button onClick={() => setEditRole({ ...r })} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Edit"><Pencil className="h-4 w-4" /></button><button onClick={() => removeRole(r)} className="rounded-lg p-2 text-red-600 hover:bg-red-50" aria-label="Delete"><Trash2 className="h-4 w-4" /></button></div>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">{r.permissions.map((p) => <span key={p} className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium">{LABELS[p] || p}</span>)}</div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!editAdmin} onClose={() => setEditAdmin(null)} title={editAdmin?._id ? 'Edit admin' : 'Add admin'}>
        {editAdmin && (
          <form onSubmit={saveAdmin} className="space-y-3">
            <div><label className="label">Name</label><input required value={editAdmin.name} onChange={(e) => setEditAdmin({ ...editAdmin, name: e.target.value })} className="input" /></div>
            <div><label className="label">Email</label><input required type="email" disabled={!!editAdmin._id} value={editAdmin.email} onChange={(e) => setEditAdmin({ ...editAdmin, email: e.target.value })} className="input disabled:bg-slate-50" /></div>
            <div><label className="label">{editAdmin._id ? 'New password (leave empty to keep)' : 'Password (min 8)'}</label><input type="password" minLength={editAdmin._id ? 0 : 8} required={!editAdmin._id} value={editAdmin.password} onChange={(e) => setEditAdmin({ ...editAdmin, password: e.target.value })} className="input" /></div>
            <div><label className="label">Role</label>
              <select value={editAdmin.adminRole} onChange={(e) => setEditAdmin({ ...editAdmin, adminRole: e.target.value })} className="input" disabled={editAdmin._id === me._id}>
                <option value="">Super admin (full access)</option>{data.roles.map((r) => <option key={r._id} value={r._id}>{r.name}</option>)}
              </select>
            </div>
            <button disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save'}</button>
          </form>
        )}
      </Modal>
      <Modal open={!!editRole} onClose={() => setEditRole(null)} title={editRole?._id ? 'Edit role' : 'New role'} wide>
        {editRole && (
          <form onSubmit={saveRole} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div><label className="label">Role name</label><input required value={editRole.name} onChange={(e) => setEditRole({ ...editRole, name: e.target.value })} className="input" /></div>
              <div><label className="label">Description</label><input value={editRole.description} onChange={(e) => setEditRole({ ...editRole, description: e.target.value })} className="input" /></div>
            </div>
            <div><label className="label">Sidebar sections & permissions</label>
              <div className="grid gap-2 sm:grid-cols-3">
                {data.permissions.map((p) => {
                  const on = editRole.permissions.includes(p);
                  return <label key={p} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-sm ${on ? 'border-brand-900 bg-brand-50' : 'border-slate-200'}`}><input type="checkbox" checked={on} onChange={() => setEditRole({ ...editRole, permissions: on ? editRole.permissions.filter((x) => x !== p) : [...editRole.permissions, p] })} />{LABELS[p] || p}</label>;
                })}
              </div>
            </div>
            <button disabled={busy} className="btn-primary w-full">{busy ? 'Saving…' : 'Save role'}</button>
          </form>
        )}
      </Modal>
    </>
  );
}
