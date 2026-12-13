import { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { dateTime } from '../api';
import { PageHead } from '../components/ui';

export default function Notifications() {
  const [f, setF] = useState({ title: '', body: '', link: '', audience: 'all', city: '' });
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([]);
  const load = () => api.get('/admin/notifications/history').then(({ data }) => setHistory(data.items)).catch(() => {});
  useEffect(() => { load(); }, []);
  const send = async (e) => {
    e.preventDefault();
    if (!window.confirm('Send this notification now?')) return;
    setBusy(true);
    try { const { data } = await api.post('/admin/notify', f); toast.success(data.message); setF({ ...f, title: '', body: '', link: '' }); load(); } catch (err) { toast.error(err.message); } finally { setBusy(false); }
  };
  return (
    <>
      <PageHead title="Notifications" subtitle="Send in-app notifications to users on website and app" />
      <div className="grid gap-6 xl:grid-cols-2">
        <form onSubmit={send} className="card space-y-4 p-6">
          <div><label className="label">Audience</label>
            <select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })} className="input"><option value="all">All users</option><option value="business">Business accounts</option><option value="city">Users in a city</option></select>
          </div>
          {f.audience === 'city' && <div><label className="label">City</label><input required value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} className="input" /></div>}
          <div><label className="label">Title</label><input required maxLength={80} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} className="input" placeholder="e.g. Diwali offer: Featured ads 50% off" /></div>
          <div><label className="label">Message</label><textarea rows={3} maxLength={300} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} className="input" /></div>
          <div><label className="label">Link (optional)</label><input value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} className="input" placeholder="/packages" /></div>
          <button disabled={busy} className="btn-primary"><Send className="h-4 w-4" />{busy ? 'Sending…' : 'Send notification'}</button>
        </form>
        <div className="card p-6">
          <h3 className="mb-3 font-bold text-ink">Recently sent</h3>
          <div className="divide-y divide-slate-100">
            {history.map((h) => <div key={h._id} className="py-3 text-sm"><div className="font-semibold">{h.details}</div><div className="text-xs text-slate-500">by {h.admin?.name} · {dateTime(h.createdAt)}</div></div>)}
            {!history.length && <p className="text-sm text-slate-500">Nothing sent yet</p>}
          </div>
        </div>
      </div>
    </>
  );
}
